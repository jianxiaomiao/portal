import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
import { classicPortalRoute, livingBlueprintRoute, pageTitles } from './catalog'
import { DOMESTIC_SITE_NAME } from './config/projects'

const blueprintTitle = '小淼 · 工程项目集 | Java 后端与全栈开发'
export const routes = __PORTAL_BLUEPRINT_HOME__
  ? [...Object.keys(pageTitles), livingBlueprintRoute]
  : Object.keys(pageTitles).filter((route) => route !== classicPortalRoute)

export function isBlueprintRoute(route: string) {
  return __PORTAL_BLUEPRINT_HOME__ && (route === '/' || route === livingBlueprintRoute)
}

export async function render(route: string, template: string) {
  const blueprint = isBlueprintRoute(route)
  const app = blueprint
    ? createSSRApp((await import('./blueprint/LivingBlueprintPage.vue')).default)
    : createSSRApp(App, {
        route: route === classicPortalRoute ? '/' : route,
        domestic: __PORTAL_DOMESTIC__,
      })
  const html = await renderToString(app)
  const title = blueprint
    ? blueprintTitle
    : __PORTAL_DOMESTIC__ && route === '/' ? DOMESTIC_SITE_NAME : pageTitles[route]

  const canonical = route === classicPortalRoute
    ? '<link rel="canonical" href="https://myxiaomiao.com/classic/" />'
    : route === '/' && import.meta.env.BASE_URL === '/portal/'
      ? '<link rel="canonical" href="https://jianxiaomiao.github.io/portal/" />'
      : ''
  return template
    .replaceAll('PORTAL_PAGE_TITLE', title)
    .replace('<!--portal-indexing-->', canonical)
    .replace('<!--blueprint-indexing-->', route === livingBlueprintRoute
      ? '<meta name="robots" content="noindex,follow" />' : '')
    .replace('<!--portal-content-->', () => html)
}
