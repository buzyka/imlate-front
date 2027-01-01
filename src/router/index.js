import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import Login from '../views/Login.vue'
import Dashboard from '../views/Dashboard.vue'
import Users from '../views/Users.vue'
import Profile from '../views/Profile.vue'
import AdminUsers from '../views/AdminUsers.vue'
import Reports from '../views/Reports.vue'
import IsamsSyncLog from '../views/IsamsSyncLog.vue'
import Settings from '../views/Settings.vue'

const routes = [
  { path: '/login', name: 'login', component: Login },
  { path: '/', name: 'dashboard', component: Dashboard, meta: { requiresAuth: true } },
  { path: '/users', name: 'users', component: Users, meta: { requiresAuth: true } },
  { path: '/admin-users', name: 'admin-users', component: AdminUsers, meta: { requiresAuth: true } },
  { path: '/settings', name: 'settings', component: Settings, meta: { requiresAuth: true } },
  { path: '/profile', name: 'profile', component: Profile, meta: { requiresAuth: true } },
  { path: '/reports', component: Reports, meta: { requiresAuth: true } },
  // a Reports tab with its own route: the filters live in its query, so a link opens the same entries
  { path: '/reports/isams-sync-log', name: 'isams-sync-log', component: IsamsSyncLog, meta: { requiresAuth: true } },
]

const router = createRouter({
  history: createWebHistory('/admin/'),
  routes,
})

// Returns the redirect, or nothing to continue (the `next` callback is deprecated since Vue Router 5.0.3).
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.token) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.name === 'login' && auth.token) return { path: '/' }
})

export default router
