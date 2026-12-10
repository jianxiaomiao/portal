import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { payload, changedPayload } from './src/codeville/journey/fixtures'

function resources(folder: string, name: string) {
  const files = readdirSync(folder).sort()
  const hash = createHash('sha256')
  for (const file of files)
    hash.update(file).update(readFileSync(join(folder, file)))
  return { folder, files, prefix: name + '-' + hash.digest('hex').slice(0, 12) }
}
const inspect = process.env.PORTAL_INSPECT === '1'
if (inspect && basename(process.env.PORTAL_OUT || 'dist') !== 'dist-check')
  throw new Error('PORTAL_INSPECT=1 requires a separate dist-check output directory.')

const media = resources('src/media', 'media')
const town = resources('src/codeville/resources', 'town')
const base =
  process.env.PORTAL_BASE ||
  (process.env.GITHUB_ACTIONS && process.env.GITHUB_REPOSITORY
    ? '/' + process.env.GITHUB_REPOSITORY.split('/')[1] + '/'
    : '/')
const target = process.env.PORTAL_TARGET || 'pages'
if (target !== 'ecs' && target !== 'pages')
  throw new Error('PORTAL_TARGET must be ecs or pages.')
const blueprintHome = target === 'ecs'
if (blueprintHome && base !== '/')
  throw new Error('The ECS target requires PORTAL_BASE=/.')

const blueprintAssets = new Map<string, { file: string; type: string }>()
if (blueprintHome) {
  for (const file of readdirSync('blueprint-assets').filter((name) => name.endsWith('.webp')))
    blueprintAssets.set('blueprint/' + file, { file: join('blueprint-assets', file), type: 'image/webp' })
  blueprintAssets.set('downloads/living-blueprint.pdf', {
    file: 'blueprint-assets/living-blueprint.pdf',
    type: 'application/pdf',
  })
}

function staticPortal(): Plugin {
  return {
    name: 'portal-static-pages',
    generateBundle() {
      if (this.environment.config.build.ssr) return
      for (const [fileName, asset] of blueprintAssets)
        this.emitFile({ type: 'asset', fileName, source: readFileSync(asset.file) })
      for (const group of [media, town])
        for (const file of group.files)
          this.emitFile({
            type: 'asset',
            fileName: group.prefix + '/' + file,
            source: readFileSync(join(group.folder, file)),
          })
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url || '/', 'http://localhost').pathname
        const asset = blueprintAssets.get(path.slice(base.length))
        if (path.startsWith(base) && asset) {
          const data = readFileSync(asset.file)
          res.setHeader('Content-Type', asset.type)
          res.setHeader('Content-Length', data.length)
          return res.end(data)
        }
        for (const group of [media, town])
          if (path.startsWith(base + group.prefix + '/')) {
            const file = basename(path)
            if (!group.files.includes(file)) return next()
            const types: Record<string, string> = {
              webp: 'image/webp',
              jpg: 'image/jpeg',
              json: 'application/json',
              glb: 'model/gltf-binary',
            }
            const data = readFileSync(join(group.folder, file))
            res.setHeader(
              'Content-Type',
              types[file.split('.').pop()!] || 'application/octet-stream',
            )
            res.setHeader('Content-Length', data.length)
            return res.end(data)
          }
        if (
          !path.startsWith(base) ||
          path.startsWith(base + 'demos/') ||
          !req.headers.accept?.includes('text/html')
        )
          return next()
        try {
          const { routes, isBlueprintRoute, render } =
            await server.ssrLoadModule('/src/render.ts')
          const route =
            '/' + path.slice(base.length).replace(/index\.html$/, '')
          const key = routes.includes(route) ? route : '/404.html'
          const template = isBlueprintRoute(key)
            ? 'living-blueprint/index.html'
            : 'index.html'
          res.statusCode = key === '/404.html' ? 404 : 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(
            await render(
              key,
              await server.transformIndexHtml(
                path,
                readFileSync(template, 'utf8'),
              ),
            ),
          )
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
export default defineConfig({
  base,
  plugins: [vue(), staticPortal()],
  define: {
    __JOURNEY_DIGESTS__: JSON.stringify({
      original: createHash('sha256').update(JSON.stringify(payload)).digest('hex'),
      altered: createHash('sha256').update(JSON.stringify(changedPayload)).digest('hex'),
    }),
    __MEDIA_DIR__: JSON.stringify(media.prefix),
    __TOWN_DIR__: JSON.stringify(town.prefix),
    __MODEL_BYTES__: JSON.stringify(Object.fromEntries(
      town.files.filter(file => file.endsWith('.glb')).map(file => [file, statSync(join(town.folder, file)).size]),
    )),
    __CV_INSPECT__: inspect,
    __PORTAL_BLUEPRINT_HOME__: blueprintHome,
    __PORTAL_DOMESTIC__: process.env.PORTAL_SITE === 'cn',
  },
  build: {
    outDir: process.env.PORTAL_OUT || 'dist',
    rollupOptions: {
      input: blueprintHome
        ? [resolve('index.html'), resolve('living-blueprint/index.html')]
        : resolve('index.html'),
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/build/')) return 'three'
        },
      },
    },
  },
})
