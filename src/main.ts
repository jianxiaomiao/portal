import { createSSRApp } from 'vue'
import App from './App.vue'
import './styles/playful-bento.css'
import './styles/blog-motion.css'
import './styles/expedition.css'

const host = document.getElementById('portal-app')
const route =
  host?.querySelector<HTMLElement>('[data-route]')?.dataset.route || '/'

createSSRApp(App, { route }).mount('#portal-app')

if (route === '/' && new URLSearchParams(location.search).get('motion') === 'preview') {
  void import('./motion-preview')
}
