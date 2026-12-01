import { createSSRApp } from 'vue'
import App from './App.vue'
import './styles/playful-bento.css'

const host = document.getElementById('portal-app')
const route =
  host?.querySelector<HTMLElement>('[data-route]')?.dataset.route || '/'

createSSRApp(App, { route }).mount('#portal-app')
