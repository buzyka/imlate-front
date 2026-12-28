<template>
  <div class="page settings-page">
    <el-card class="card" shadow="never">
      <template #header>
        <PageHeader
          title="Settings"
          subtitle="Manage tracking page branding, animation timings and the late arrival time."
          size="page"
        >
          <template #actions>
            <!-- reloads the theme; the Attendance tab loads its own value -->
            <el-button v-if="activeTab === 'theme'" :loading="loading" @click="fetchTheme">Refresh</el-button>
          </template>
        </PageHeader>
      </template>

      <el-tabs v-model="activeTab">
        <el-tab-pane label="Theme" name="theme">
          <div class="theme-grid">
            <el-card v-for="slot in slotDefinitions" :key="slot.key" class="asset-card" shadow="hover">
              <template #header>
                <div class="asset-card-header">
                  <div>
                    <strong>{{ slot.label }}</strong>
                    <p>{{ slot.help }}</p>
                  </div>
                  <el-tag :type="assetState(slot.key).is_custom ? 'success' : 'info'" size="small">
                    {{ assetState(slot.key).is_custom ? 'Custom' : 'Default' }}
                  </el-tag>
                </div>
              </template>

              <div class="asset-preview-wrap">
                <img :src="assetState(slot.key).current_url" :alt="slot.label" class="asset-preview" />
              </div>

              <div class="asset-meta">
                <span>Accepted: {{ slot.acceptLabel }}</span>
                <span v-if="assetUpdated(slot.key)">Updated: {{ assetUpdated(slot.key) }}</span>
              </div>

              <input
                :ref="(el) => setFileInputRef(slot.key, el)"
                type="file"
                :accept="slot.accept"
                class="hidden-input"
                @change="onFileSelected(slot.key, $event)"
              />

              <div class="asset-actions">
                <el-button :loading="uploading[slot.key]" @click="openFilePicker(slot.key)"> Upload </el-button>
                <el-button
                  type="danger"
                  plain
                  :disabled="!assetState(slot.key).is_custom"
                  :loading="resetting[slot.key]"
                  @click="resetAsset(slot.key)"
                >
                  Reset
                </el-button>
              </div>
            </el-card>
          </div>

          <el-divider />

          <el-card class="timing-card" shadow="never">
            <template #header>
              <div class="timing-header">
                <div>
                  <strong>Animation Duration</strong>
                  <p>Control how long welcome and goodbye GIFs stay visible on the tracking page.</p>
                </div>
              </div>
            </template>

            <el-form label-position="top">
              <div class="timing-fields">
                <el-form-item label="Welcome animation (seconds)">
                  <el-input-number
                    v-model="welcomeSeconds"
                    :min="1.8"
                    :max="60"
                    :step="0.1"
                    :precision="1"
                    v-bind="decimalInputProps"
                    value-on-clear="min"
                    controls-position="right"
                  />
                </el-form-item>

                <el-form-item label="Goodbye animation (seconds)">
                  <el-input-number
                    v-model="goodbyeSeconds"
                    :min="1.8"
                    :max="60"
                    :step="0.1"
                    :precision="1"
                    v-bind="decimalInputProps"
                    value-on-clear="min"
                    controls-position="right"
                  />
                </el-form-item>
              </div>
              <el-button type="primary" :loading="savingSettings" @click="saveSettings">Save timings</el-button>
            </el-form>
          </el-card>
        </el-tab-pane>

        <!-- lazy: the threshold loads when the tab is first opened -->
        <el-tab-pane label="Attendance" name="attendance" lazy>
          <LateThresholdCard />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  THEME_DEFAULTS,
  THEME_SLOTS,
  createDefaultTheme,
  fetchTheme as fetchThemeRequest,
  resetThemeAsset,
  saveThemeSettings,
  uploadThemeAsset,
} from '../services/theme.js'
import { decimalInputProps, formatDateTime } from '../features/format.js'
import PageHeader from '../components/ui/PageHeader.vue'
import LateThresholdCard from '../components/settings/LateThresholdCard.vue'

const activeTab = ref('theme')
const loading = ref(false)
const savingSettings = ref(false)
const welcomeSeconds = ref(1.8)
const goodbyeSeconds = ref(1.8)
const theme = ref({
  ...createDefaultTheme(),
})

const uploading = ref({})
const resetting = ref({})
const fileInputs = ref({})

const slotDefinitions = THEME_SLOTS.map((slot) => ({
  key: slot.key,
  label: slot.label,
  help: slot.description,
  accept: slot.accept,
  acceptLabel: slot.accept.replaceAll('image/', '').toUpperCase().replaceAll(',', ', '),
}))

function assetState(slot) {
  return (
    theme.value.assets?.[slot] || {
      current_url: '',
      default_url: '',
      is_custom: false,
      updated_at: '',
    }
  )
}

function setThemePayload(data) {
  theme.value = data
  welcomeSeconds.value = msToSeconds(data.settings?.welcome_duration_ms ?? THEME_DEFAULTS.welcome_duration_ms)
  goodbyeSeconds.value = msToSeconds(data.settings?.goodbye_duration_ms ?? THEME_DEFAULTS.goodbye_duration_ms)
}

async function fetchTheme() {
  loading.value = true
  try {
    setThemePayload(await fetchThemeRequest())
  } catch (err) {
    ElMessage.error(err.response?.data?.error || 'Failed to load theme settings')
  } finally {
    loading.value = false
  }
}

function openFilePicker(slot) {
  fileInputs.value[slot]?.click()
}

async function onFileSelected(slot, event) {
  const file = event.target.files?.[0]
  if (!file) return

  uploading.value = { ...uploading.value, [slot]: true }
  try {
    setThemePayload(await uploadThemeAsset(slot, file))
    ElMessage.success('Asset uploaded')
  } catch (err) {
    ElMessage.error(err.response?.data?.error || 'Failed to upload asset')
  } finally {
    uploading.value = { ...uploading.value, [slot]: false }
    if (event.target) event.target.value = ''
  }
}

async function resetAsset(slot) {
  try {
    await ElMessageBox.confirm(`Reset ${slot.replaceAll('_', ' ')} to the default asset?`, 'Confirm Reset', {
      type: 'warning',
      confirmButtonText: 'Reset',
      cancelButtonText: 'Cancel',
      // the same as confirmDelete: focus the dialog, not the destructive button
      autofocus: false,
    })
  } catch {
    return
  }

  resetting.value = { ...resetting.value, [slot]: true }
  try {
    setThemePayload(await resetThemeAsset(slot))
    ElMessage.success('Asset reset')
  } catch (err) {
    ElMessage.error(err.response?.data?.error || 'Failed to reset asset')
  } finally {
    resetting.value = { ...resetting.value, [slot]: false }
  }
}

async function saveSettings() {
  savingSettings.value = true
  try {
    setThemePayload(
      await saveThemeSettings({
        welcome_duration_ms: secondsToMs(welcomeSeconds.value),
        goodbye_duration_ms: secondsToMs(goodbyeSeconds.value),
      }),
    )
    ElMessage.success('Animation timings saved')
  } catch (err) {
    ElMessage.error(err.response?.data?.error || 'Failed to save animation timings')
  } finally {
    savingSettings.value = false
  }
}

function setFileInputRef(slot, el) {
  if (el) fileInputs.value[slot] = el
}

// empty when the asset was never changed (no date, or the backend's zero date)
function assetUpdated(slot) {
  return formatDateTime(assetState(slot).updated_at)
}

function msToSeconds(ms) {
  return Number((ms / 1000).toFixed(1))
}

function secondsToMs(seconds) {
  return Math.round(Number(seconds) * 1000)
}

onMounted(fetchTheme)
</script>

<style scoped>
.settings-page {
  gap: var(--il-space-6);
}

.timing-header strong,
.asset-card-header strong {
  margin: 0;
  font-size: var(--el-font-size-base);
  color: var(--el-text-color-primary);
}

.timing-header p,
.asset-card-header p {
  margin: 6px 0 0; /* no token: the kit uses this literal too */
  color: var(--el-text-color-regular);
  font-size: var(--il-fs-help);
  line-height: var(--il-lh-snug);
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--il-space-4);
}

/* Asset slots and the timings card: the kit's Card (16px radius, card border) */
.asset-card,
.timing-card {
  --el-card-border-radius: var(--il-radius-card-lg);
  --el-card-border-color: var(--il-border-card);
}

/* Slots get the card shadow on hover only (shadow="hover"), no lift */
.asset-card {
  --el-box-shadow-light: var(--il-shadow-card);
}

/* The tag sits on the title line: centred, it dropped lower on a card whose description wraps to three lines */
.asset-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--il-space-3);
}

.asset-card-header .el-tag {
  flex: none;
}

/* The one gradient the design system allows */
.asset-preview-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  margin-bottom: var(--il-space-3);
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--il-radius-card);
  background: var(--il-surface-asset);
}

.asset-preview {
  display: block;
  width: 100%;
  max-height: 240px;
  object-fit: contain;
}

.asset-meta {
  display: grid;
  gap: var(--il-space-1);
  margin-bottom: var(--il-space-3);
  color: var(--el-text-color-secondary);
  font-size: var(--il-fs-meta);
}

.asset-actions {
  display: flex;
  gap: var(--il-space-2);
}

/* Element Plus spaces sibling buttons with a left margin; the row's gap does that here */
.asset-actions .el-button + .el-button {
  margin-left: 0;
}

.timing-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--il-space-4);
}

.hidden-input {
  display: none;
}
</style>
