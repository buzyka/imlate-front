import { test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { reloadSignedOutPageOnRestore } from './back-forward-guard.js'

function fakeWindow() {
  const target = new EventTarget()
  target.location = { reload: vi.fn() }
  return target
}

const pageshow = (persisted) => Object.assign(new Event('pageshow'), { persisted })

test('a page restored from the back-forward cache without a session reloads', () => {
  const win = fakeWindow()
  reloadSignedOutPageOnRestore({ hasSession: () => false, win })

  win.dispatchEvent(pageshow(true))
  assert.equal(win.location.reload.mock.calls.length, 1)
})

test('a normal load, or a restore with a session, does not reload', () => {
  const win = fakeWindow()
  let signedIn = false
  const stop = reloadSignedOutPageOnRestore({ hasSession: () => signedIn, win })

  win.dispatchEvent(pageshow(false))
  signedIn = true
  win.dispatchEvent(pageshow(true))
  assert.equal(win.location.reload.mock.calls.length, 0)

  stop()
  signedIn = false
  win.dispatchEvent(pageshow(true))
  assert.equal(win.location.reload.mock.calls.length, 0)
})
