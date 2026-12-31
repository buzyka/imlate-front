import { afterEach, test, vi } from 'vitest'
import assert from 'node:assert/strict'
import api from './api.js'

vi.mock('./api.js', () => ({ default: { get: vi.fn() } }))

const visitors = [
  { id: 1, name: 'Ada', surname: 'Lovelace', form_group: '7 A', keys: ['x'] },
  { id: 2, name: 'Grace', surname: 'Hopper', form_group: null },
  { id: 3, name: 'Lovis', surname: 'Brown', form_group: '' },
]

afterEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
})

const load = async () => (await import('./visitor-directory.js')).loadVisitorDirectory

test('the directory is loaded once and keeps the id, name and form group only', async () => {
  api.get.mockResolvedValue({ data: visitors })
  const loadVisitorDirectory = await load()

  const first = await loadVisitorDirectory()
  await loadVisitorDirectory()

  assert.deepEqual(api.get.mock.calls, [['/visitors']])
  assert.deepEqual(first[0], { id: 1, name: 'Ada', surname: 'Lovelace', form_group: '7 A' })
})

test('a failed load resolves to an empty list and is tried again next time', async () => {
  api.get.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce({ data: visitors })
  const loadVisitorDirectory = await load()

  assert.deepEqual(await loadVisitorDirectory(), [])
  assert.equal((await loadVisitorDirectory()).length, 3)
  assert.equal(api.get.mock.calls.length, 2)
})

test('the directory is loaded again once it is a few minutes old', async () => {
  api.get.mockResolvedValue({ data: visitors })
  const loadVisitorDirectory = await load()

  await loadVisitorDirectory(1000)
  await loadVisitorDirectory(1000 + 4 * 60 * 1000)
  assert.equal(api.get.mock.calls.length, 1)
  await loadVisitorDirectory(1000 + 6 * 60 * 1000)
  assert.equal(api.get.mock.calls.length, 2)
})
