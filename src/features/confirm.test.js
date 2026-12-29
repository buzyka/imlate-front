import { beforeEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { ElMessageBox } from 'element-plus'
import { confirmDelete } from './confirm.js'

vi.mock('element-plus', () => ({
  ElMessageBox: { confirm: vi.fn() },
}))

beforeEach(() => {
  vi.mocked(ElMessageBox.confirm).mockReset()
})

test('opens a warning confirm with a danger Delete button that does not take focus', async () => {
  vi.mocked(ElMessageBox.confirm).mockResolvedValue('confirm')

  assert.equal(await confirmDelete('Delete visitor "Ada Lovelace"?'), true)
  assert.deepEqual(vi.mocked(ElMessageBox.confirm).mock.calls[0], [
    'Delete visitor "Ada Lovelace"?',
    'Confirm',
    {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonType: 'danger',
      autofocus: false,
    },
  ])
})

test('passes a custom title', async () => {
  vi.mocked(ElMessageBox.confirm).mockResolvedValue('confirm')

  await confirmDelete('Delete user "j.doe"? This cannot be undone.', { title: 'Confirm Delete' })
  assert.equal(vi.mocked(ElMessageBox.confirm).mock.calls[0][1], 'Confirm Delete')
})

test('resolves to false when the user cancels or closes the dialog', async () => {
  vi.mocked(ElMessageBox.confirm).mockRejectedValueOnce('cancel').mockRejectedValueOnce('close')

  assert.equal(await confirmDelete('Delete visitor "Ada Lovelace"?'), false)
  assert.equal(await confirmDelete('Delete visitor "Ada Lovelace"?'), false)
})
