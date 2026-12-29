import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './assets/styles/tokens/index.css'
import App from './App.vue'
import router from './router/index.js'
import { installAuthLifecycle } from './services/api.js'
import { useAuthStore } from './stores/auth.js'
import { startWeeksOnMonday } from './features/week-start.js'
import { reloadSignedOutPageOnRestore } from './features/back-forward-guard.js'
import { ACCESS_TOKEN_KEY } from './features/auth-session.js'
import './assets/styles/global.css'

startWeeksOnMonday()
const app = createApp(App)
app.use(createPinia())
useAuthStore().startSessionSync()
reloadSignedOutPageOnRestore({ hasSession: () => !!localStorage.getItem(ACCESS_TOKEN_KEY) })
installAuthLifecycle()
app.use(router)
app.use(ElementPlus)
app.mount('#app')
