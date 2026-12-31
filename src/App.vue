<template>
  <el-container class="app-shell">
    <el-aside v-if="isAuthed" width="var(--il-aside-width)" class="app-aside">
      <router-link to="/" class="menu-logo" aria-label="Go to ImLate admin home">
        <img src="./assets/big-logo.png" alt="ImLate" />
      </router-link>
      <nav class="side-nav" aria-label="Main">
        <router-link
          v-for="item in NAV_ITEMS"
          :key="item.to"
          :to="item.to"
          class="side-nav-item"
          :class="{ 'is-active': isInSection(item.to) }"
          active-class="is-active"
        >
          {{ item.label }}
        </router-link>
      </nav>
      <div class="aside-spacer"></div>
      <el-popover
        ref="helpPopover"
        placement="right-end"
        :width="320"
        trigger="click"
        @show="onHelpShow"
        @hide="onHelpHide"
      >
        <template #reference>
          <button ref="helpButton" type="button" class="help-btn">
            <el-icon :size="16"><QuestionFilled /></el-icon>
            <span>Help</span>
          </button>
        </template>
        <div class="help-panel">
          <h3>About ImLate</h3>
          <p class="help-desc">
            Student attendance and visitor registration system. Track who enters and leaves the building with RFID keys,
            manage visitors, and generate reports.
          </p>
          <div class="help-versions">
            <span><b>UI version:</b> {{ uiVersion }}</span>
            <span v-if="backendVersionLoading"><b>Server:</b> loading...</span>
            <span v-else><b>Server:</b> {{ backendVersion }}</span>
          </div>
          <div class="help-links">
            <a href="https://imlate.buzyka.com/" target="_blank" rel="noopener" class="help-link-card">
              <el-icon :size="18"><Document /></el-icon>
              <span>Documentation</span>
            </a>
            <a
              href="https://imlate.buzyka.com/getting-started.html"
              target="_blank"
              rel="noopener"
              class="help-link-card"
            >
              <el-icon :size="18"><Compass /></el-icon>
              <span>Getting Started</span>
            </a>
          </div>
        </div>
      </el-popover>
    </el-aside>
    <el-container class="app-content">
      <el-header
        v-if="isAuthed"
        height="var(--il-header-height)"
        class="app-header"
        :class="{ 'app-header--alarm': fireAlarm.enabled }"
      >
        <div v-if="fireAlarm.enabled" class="alarm-banner">
          <el-icon :size="14"><WarningFilled /></el-icon>
          <span>{{ FIRE_ALARM_BANNER_TEXT }}</span>
        </div>
        <div class="spacer"></div>
        <FireAlarmControl />
        <el-button size="small" text @click="$router.push('/profile')">{{ auth.userName }}</el-button>
        <el-button size="small" @click="logout">Logout</el-button>
      </el-header>
      <el-main ref="mainRef" class="app-main" :class="{ 'app-main--wash': hasPageWash }">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { QuestionFilled, Document, Compass, WarningFilled } from '@element-plus/icons-vue'
import { useAuthStore } from './stores/auth.js'
import { useFireAlarmStore } from './stores/fireAlarm.js'
import { FIRE_ALARM_BANNER_TEXT } from './features/fire-alarm.js'
import FireAlarmControl from './components/FireAlarmControl.vue'
import api from './services/api.js'

const auth = useAuthStore()
const route = useRoute()
const fireAlarm = useFireAlarmStore()
// Text only, no icons (the UI kit sidebar). Real links, so Tab and Enter reach them.
const NAV_ITEMS = [
  { to: '/users', label: 'Visitors' },
  { to: '/admin-users', label: 'Admin Users' },
  { to: '/reports', label: 'Reports' },
  { to: '/settings', label: 'Settings' },
]
// A report with its own route (/reports/isams-sync-log) still marks Reports
const isInSection = (to) => route.path.startsWith(`${to}/`)
const isAuthed = computed(() => !!auth.token)
// Grey page wash behind every signed-in screen except the Dashboard, which stays white (D1).
const hasPageWash = computed(() => isAuthed.value && route.path !== '/')
// .app-main is the scroll container, not the window, so the router's scrollBehavior cannot reset it.
// Path only: a query change (a report tab, a filter) keeps the position.
const mainRef = ref(null)
watch(
  () => route.path,
  () => {
    const el = mainRef.value?.$el
    if (el) el.scrollTop = 0
  },
)
const logout = async () => {
  fireAlarm.stopPolling()
  await auth.logout()
  window.location.href = '/admin/login'
}

watch(
  isAuthed,
  (authed) => {
    if (authed) fireAlarm.startPolling()
    else fireAlarm.reset()
  },
  { immediate: true },
)

onUnmounted(() => fireAlarm.stopPolling())

const uiVersion = import.meta.env.VITE_APP_VERSION
const backendVersion = ref('')
const backendVersionLoading = ref(false)

// Esc closes Help (Element Plus popovers do not) and puts focus back on the Help button.
const helpPopover = ref(null)
const helpButton = ref(null)

function closeHelpOnEscape(event) {
  if (event.key !== 'Escape') return
  // only when focus is on Help or in its panel: Esc in another control or dialog is not for Help
  if (event.target !== helpButton.value && !event.target.closest?.('.help-panel')) return
  helpPopover.value?.hide()
  helpButton.value?.focus()
}

function onHelpShow() {
  fetchBackendVersion()
  document.addEventListener('keydown', closeHelpOnEscape)
}

function onHelpHide() {
  document.removeEventListener('keydown', closeHelpOnEscape)
}

onUnmounted(onHelpHide)

async function fetchBackendVersion() {
  backendVersionLoading.value = true
  try {
    const { data } = await api.get('/version')
    backendVersion.value = data.version
  } catch {
    backendVersion.value = 'unavailable'
  } finally {
    backendVersionLoading.value = false
  }
}
</script>

<style scoped>
.app-shell {
  height: 100vh;
  display: flex;
  overflow: hidden;
}
.app-content {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
/* No padding: each screen brings its own frame (.page, or the Dashboard's own layout). */
.app-main {
  min-height: 0;
  overflow: auto;
  padding: 0;
}
.app-main--wash {
  /* .page paints the same wash; this one also covers short or narrow pages and the il-fade-up start */
  background: var(--il-surface-page);
}
.app-header {
  display: flex;
  align-items: center;
  gap: var(--il-space-3);
  --el-header-padding: 0 var(--il-space-3);
  border-bottom: 1px solid var(--il-border-hairline);
  background: var(--el-bg-color);
  position: sticky;
  top: 0;
  z-index: 10;
}
.app-header--alarm {
  background: var(--el-color-danger);
  border-bottom-color: var(--el-color-danger-dark-2);
}
.alarm-banner {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--el-color-white);
  font-size: var(--il-fs-help);
  font-weight: var(--il-fw-semibold);
}
/* the bar is only 36px tall, truncate instead of wrapping */
.alarm-banner span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.alarm-banner .el-icon {
  flex: none;
}
/* the username button is transparent, it needs contrast on the red bar */
.app-header--alarm :deep(.el-button.is-text) {
  color: var(--el-color-white);
}
/* blue on the red bar is 1.1:1, so keyboard focus is white here, as on Fire Alarm; .app-header doubled to
   beat the global text-button ring in global.css */
.app-header.app-header--alarm :deep(.el-button:focus-visible) {
  outline-color: var(--el-color-white);
}
.app-header--alarm :deep(.el-button.is-text:hover) {
  background: var(--el-color-danger-dark-2);
  color: var(--el-color-white);
}
/* the header gap already spaces the buttons; Element Plus adds 12px more between adjacent buttons */
.app-header :deep(.el-button + .el-button) {
  margin-left: 0;
}
.spacer {
  flex: 1;
}
.app-aside {
  border-right: 1px solid var(--il-border-hairline);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  height: 100vh;
}
.menu-logo {
  padding: var(--il-space-4) 10px 10px;
  display: flex;
  justify-content: center;
  text-decoration: none;
}
.menu-logo:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: -2px;
}
.menu-logo img {
  width: 100%;
  height: auto;
  display: block;
}
/* the UI kit SidebarMenu: 56px text rows, primary text and an inset right marker when active */
.side-nav {
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color);
}
.side-nav-item {
  display: flex;
  align-items: center;
  height: 56px; /* no token: the kit's row height, the same as Element Plus's menu item */
  padding: 0 var(--il-space-6);
  color: var(--el-text-color-primary);
  font-size: var(--el-font-size-base);
  white-space: nowrap;
  text-decoration: none;
  transition:
    background-color var(--el-transition-duration) var(--il-ease),
    color var(--el-transition-duration) var(--il-ease);
}
.side-nav-item:hover {
  background-color: var(--el-color-primary-light-9);
}
.side-nav-item:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: -2px;
}
/* inset so the item does not change size */
.side-nav-item.is-active {
  color: var(--el-color-primary);
  box-shadow: inset -2px 0 0 var(--el-color-primary);
}
.aside-spacer {
  flex: 1;
}
.help-btn {
  display: flex;
  align-items: center;
  gap: var(--il-space-2);
  width: 100%;
  padding: var(--il-space-3) var(--il-space-6);
  cursor: pointer;
  color: var(--el-text-color-regular);
  font-size: var(--el-font-size-base);
  font-family: inherit;
  background: none;
  border: none;
  border-top: 1px solid var(--il-border-hairline);
  transition: background var(--il-dur-base) var(--il-ease);
}
.help-btn:hover {
  background: var(--el-fill-color-light);
}
.help-btn:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: -2px;
}
.help-panel {
  /* the popover sets line-height 1.4; the UI kit's HelpPanel uses the normal line height */
  line-height: normal;
}
.help-panel h3 {
  margin: 0 0 var(--il-space-2);
  font-size: var(--il-fs-card-header);
  color: var(--el-text-color-primary);
}
.help-desc {
  font-size: var(--il-fs-help);
  color: var(--el-text-color-regular);
  line-height: var(--il-lh-body);
  margin: 0 0 var(--il-space-3);
}
.help-versions {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--il-fs-meta);
  color: var(--el-text-color-secondary);
  margin-bottom: 14px;
  padding-bottom: var(--il-space-3);
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.help-links {
  display: flex;
  gap: 10px;
}
.help-link-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px var(--il-space-2);
  border-radius: var(--il-radius-tag);
  border: 1px solid var(--el-border-color-light);
  text-decoration: none;
  color: var(--el-color-primary);
  font-size: var(--il-fs-help);
  font-weight: var(--el-font-weight-primary);
  transition:
    border-color var(--il-dur-base) var(--il-ease),
    box-shadow var(--il-dur-base) var(--il-ease);
}
.help-link-card:hover {
  border-color: var(--el-color-primary);
  box-shadow: var(--il-shadow-link-hover);
}
.help-link-card:focus-visible {
  outline: var(--il-outline-focus);
  outline-offset: 2px;
}
</style>
