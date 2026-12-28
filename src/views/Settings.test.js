// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElMessage, ElMessageBox } from 'element-plus'
import Settings from './Settings.vue'
import { fetchTheme, resetThemeAsset, saveThemeSettings, uploadThemeAsset } from '../services/theme.js'
import { fetchLateAfter } from '../services/attendance-settings.js'

vi.mock('../services/attendance-settings.js', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchLateAfter: vi.fn().mockResolvedValue('08:30'),
}))

vi.mock('../services/theme.js', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchTheme: vi.fn(),
  uploadThemeAsset: vi.fn(),
  resetThemeAsset: vi.fn(),
  saveThemeSettings: vi.fn(),
}))

const asset = (isCustom) => ({ current_url: '/a.png', default_url: '/d.png', is_custom: isCustom, updated_at: '' })
const theme = {
  assets: {
    favicon: asset(false),
    logo_background: asset(true),
    welcome_animation: asset(false),
    goodbye_animation: asset(false),
  },
  settings: { welcome_duration_ms: 2500, goodbye_duration_ms: 1800 },
}
const mounted = []

let success
let error

beforeEach(() => {
  success = vi.spyOn(ElMessage, 'success').mockImplementation(() => {})
  error = vi.spyOn(ElMessage, 'error').mockImplementation(() => {})
  fetchTheme.mockResolvedValue(theme)
  uploadThemeAsset.mockResolvedValue(theme)
  resetThemeAsset.mockResolvedValue(theme)
  saveThemeSettings.mockResolvedValue(theme)
})

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.clearAllMocks()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

async function mountSettings() {
  const wrapper = mount(Settings, { attachTo: document.body, global: { plugins: [ElementPlus] } })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const assetCard = (wrapper, label) => wrapper.findAll('.asset-card').find((card) => card.text().includes(label))
const button = (scope, label) => scope.findAll('button').find((b) => b.text() === label)

test('Settings: each asset slot shows Custom or Default and only custom slots can be reset', async () => {
  const wrapper = await mountSettings()

  assert.equal(wrapper.findAll('.asset-card').length, 4)
  const logo = assetCard(wrapper, 'Logo background')
  const favicon = assetCard(wrapper, 'Favicon')
  assert.equal(logo.find('.el-tag').text(), 'Custom')
  assert.ok(logo.find('.el-tag').classes().includes('el-tag--success'))
  assert.equal(favicon.find('.el-tag').text(), 'Default')
  assert.equal(button(favicon, 'Reset').attributes('disabled'), '')
  assert.equal(button(logo, 'Reset').attributes('disabled'), undefined)
})

test('Settings: uploading a file sends it for its slot', async () => {
  const wrapper = await mountSettings()
  const input = assetCard(wrapper, 'Favicon').find('input[type="file"]')
  const file = new File(['x'], 'icon.png', { type: 'image/png' })
  Object.defineProperty(input.element, 'files', { value: [file] })

  await input.trigger('change')
  await flushPromises()

  assert.deepEqual(uploadThemeAsset.mock.calls[0], ['favicon', file])
  assert.deepEqual(success.mock.calls[0], ['Asset uploaded'])
})

test('Settings: Reset asks first and resets the slot when confirmed', async () => {
  const confirm = vi.spyOn(ElMessageBox, 'confirm').mockResolvedValue('confirm')
  const wrapper = await mountSettings()

  await button(assetCard(wrapper, 'Logo background'), 'Reset').trigger('click')
  await flushPromises()

  assert.equal(confirm.mock.calls[0][0], 'Reset logo background to the default asset?')
  assert.deepEqual(resetThemeAsset.mock.calls[0], ['logo_background'])
  assert.deepEqual(success.mock.calls[0], ['Asset reset'])
})

test('Settings: cancelling the Reset confirm keeps the asset', async () => {
  vi.spyOn(ElMessageBox, 'confirm').mockRejectedValue('cancel')
  const wrapper = await mountSettings()

  await button(assetCard(wrapper, 'Logo background'), 'Reset').trigger('click')
  await flushPromises()

  assert.equal(resetThemeAsset.mock.calls.length, 0)
})

test('Settings: Updated shows the day-first date, and nothing for a zero date', async () => {
  const updatedAt = new Date(2026, 8, 21, 17, 41, 22).toISOString()
  fetchTheme.mockResolvedValue({
    ...theme,
    assets: {
      ...theme.assets,
      logo_background: { ...asset(true), updated_at: updatedAt },
      favicon: { ...asset(false), updated_at: '0001-01-01T00:00:00Z' },
    },
  })
  const wrapper = await mountSettings()

  assert.match(assetCard(wrapper, 'Logo background').text(), /Updated: 21\/09\/2026, 17:41:22/)
  assert.doesNotMatch(assetCard(wrapper, 'Favicon').text(), /Updated/)
})

test('Settings: the timing fields are text inputs that show the seconds with a dot and read a comma', async () => {
  const wrapper = await mountSettings()
  const inputs = wrapper.findAll('.el-input-number input')

  assert.deepEqual(
    inputs.map((input) => [input.attributes('type'), input.element.value]),
    [
      ['text', '2.5'],
      ['text', '1.8'],
    ],
  )

  await inputs[0].setValue('3,2')
  await inputs[0].trigger('change')
  await button(wrapper, 'Save timings').trigger('click')
  await flushPromises()
  assert.equal(saveThemeSettings.mock.calls[0][0].welcome_duration_ms, 3200)
})

test('Settings: an emptied timing field goes back to the minimum, so it never saves as 0', async () => {
  const wrapper = await mountSettings()
  const welcome = wrapper.find('.el-input-number input')

  await welcome.setValue('')
  await welcome.trigger('change')
  await button(wrapper, 'Save timings').trigger('click')
  await flushPromises()
  assert.equal(saveThemeSettings.mock.calls[0][0].welcome_duration_ms, 1800)
})

test('Settings: Save timings sends the durations in milliseconds', async () => {
  const wrapper = await mountSettings()

  await button(wrapper, 'Save timings').trigger('click')
  await flushPromises()

  assert.deepEqual(saveThemeSettings.mock.calls[0], [{ welcome_duration_ms: 2500, goodbye_duration_ms: 1800 }])
  assert.deepEqual(success.mock.calls[0], ['Animation timings saved'])
})

test('Settings: a failed save shows the failure message', async () => {
  saveThemeSettings.mockRejectedValue(new Error('network'))
  const wrapper = await mountSettings()

  await button(wrapper, 'Save timings').trigger('click')
  await flushPromises()

  assert.deepEqual(error.mock.calls[0], ['Failed to save animation timings'])
})

test('Settings: the Attendance tab loads the late arrival time when it is first opened', async () => {
  const wrapper = await mountSettings()
  assert.deepEqual(
    wrapper.findAll('.el-tabs__item').map((tab) => tab.text()),
    ['Theme', 'Attendance'],
  )
  assert.equal(fetchLateAfter.mock.calls.length, 0, 'nothing loads before the tab is opened')

  await wrapper.findAll('.el-tabs__item').at(1).trigger('click')
  await flushPromises()

  assert.equal(fetchLateAfter.mock.calls.length, 1)
  assert.match(wrapper.find('.late-card').text(), /Late arrival/)
})
