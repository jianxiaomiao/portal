import { build } from 'vite'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

await build()
const output = process.env.PORTAL_OUT || 'dist'
const template = await readFile(join(output, 'index.html'), 'utf8')
const temporary = await mkdtemp(resolve('node_modules/.portal-render-'))
try {
  await build({
    build: {
      ssr: 'src/render.ts',
      outDir: temporary,
      copyPublicDir: false,
      rollupOptions: { output: { entryFileNames: 'render.mjs' } },
    },
  })
  const { routes, isBlueprintRoute, render } = await import(
    pathToFileURL(join(temporary, 'render.mjs')).href
  )
  const blueprintTemplate = isBlueprintRoute('/')
    ? await readFile(join(output, 'living-blueprint', 'index.html'), 'utf8')
    : null
  for (const route of routes) {
    const file = join(
      output,
      route.endsWith('/') ? route + 'index.html' : route,
    )
    await mkdir(dirname(file), { recursive: true })
    const routeTemplate = isBlueprintRoute(route) ? blueprintTemplate : template
    await writeFile(file, await render(route, routeTemplate))
  }
  if (blueprintTemplate) {
    const sitemap = routes
      .filter((route) => route !== '/living-blueprint/' && route !== '/404.html')
      .map((route) => `  <url><loc>https://myxiaomiao.com${route}</loc></url>`)
      .join('\n')
    await writeFile(join(output, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`)
    await writeFile(join(output, 'robots.txt'),
      'User-agent: *\nAllow: /\nSitemap: https://myxiaomiao.com/sitemap.xml\n')
  }
  console.log('Static HTML:', routes.join(' '))
} finally {
  await rm(temporary, { recursive: true, force: true })
}
