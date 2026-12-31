import { test } from 'vitest'
import assert from 'node:assert/strict'

import {
  getErpSyncNotice,
  MANUAL_TRACK_ACTIONS,
  getManualTrackActionMeta,
  getManualTrackDialogCopy,
  getManualTrackSubmitLabel,
} from './manual-tracking.js'

test('manual tracking exposes explicit sign-in and sign-out actions', () => {
  assert.deepEqual(MANUAL_TRACK_ACTIONS, ['sign_in', 'sign_out'])
})

test('manual tracking copy makes sign-in the default action', () => {
  assert.equal(getManualTrackDialogCopy('sign_in').badge, 'Sign In')
  assert.equal(getManualTrackDialogCopy('sign_in').intent, 'success')
  assert.match(getManualTrackDialogCopy('sign_in').hint, /arrived/i)
})

test('manual tracking copy makes sign-out explicit', () => {
  assert.equal(getManualTrackDialogCopy('sign_out').badge, 'Sign Out')
  assert.equal(getManualTrackDialogCopy('sign_out').intent, 'danger')
  assert.match(getManualTrackDialogCopy('sign_out').hint, /left/i)
})

test('manual tracking submit label follows selected action', () => {
  assert.equal(getManualTrackSubmitLabel('sign_in'), 'Sign In Visitor')
  assert.equal(getManualTrackSubmitLabel('sign_out'), 'Sign Out Visitor')
})

test('manual tracking action meta returns backend signed_in flag', () => {
  assert.equal(getManualTrackActionMeta('sign_in').signedIn, true)
  assert.equal(getManualTrackActionMeta('sign_out').signedIn, false)
})

test('erp_sync: ok, skipped, an unknown status or no field at all is a normal success', () => {
  assert.equal(getErpSyncNotice({ status: 'ok' }), null)
  assert.equal(getErpSyncNotice({ status: 'skipped' }), null)
  assert.equal(getErpSyncNotice({ status: 'later' }), null)
  assert.equal(getErpSyncNotice(undefined), null)
  assert.equal(getErpSyncNotice(null), null)
})

test('erp_sync: a failed sync is a warning with the backend text and the log entry', () => {
  assert.deepEqual(
    getErpSyncNotice({
      status: 'failed',
      error_type: 'connection',
      message: 'Track saved, but it may not have been recorded in iSAMS: connection to iSAMS failed.',
      log_id: 123,
    }),
    {
      type: 'warning',
      message: 'Track saved, but it may not have been recorded in iSAMS: connection to iSAMS failed.',
      logId: 123,
      errorType: 'connection',
    },
  )
  assert.deepEqual(getErpSyncNotice({ status: 'failed', error_type: 'rejected', message: '  ' }), {
    type: 'warning',
    message: 'Track saved, but it may not have been recorded in iSAMS. Check the iSAMS sync log.',
    logId: null,
    errorType: 'rejected',
  })
})

test('erp_sync: no registration period is information, not a warning', () => {
  assert.deepEqual(
    getErpSyncNotice({ status: 'failed', error_type: 'no_registration_period', message: 'No period now.', log_id: 7 }),
    { type: 'info', message: 'No period now.' },
  )
  assert.deepEqual(getErpSyncNotice({ status: 'failed', error_type: 'no_registration_period' }), {
    type: 'info',
    message: 'Track saved. There is no registration period in iSAMS right now.',
  })
})
