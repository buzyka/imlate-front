export const MANUAL_TRACK_ACTIONS = ['sign_in', 'sign_out']

const ACTION_META = Object.freeze({
  sign_in: {
    signedIn: true,
    badge: 'Sign In',
    intent: 'success',
    title: 'Register arrival',
    hint: 'Use this when the visitor has arrived and needs a manual check-in.',
    submitLabel: 'Sign In Visitor',
    successLabel: 'signed in',
  },
  sign_out: {
    signedIn: false,
    badge: 'Sign Out',
    intent: 'danger',
    title: 'Register departure',
    hint: 'Use this when the visitor has left and needs a manual check-out.',
    submitLabel: 'Sign Out Visitor',
    successLabel: 'signed out',
  },
})

export function getManualTrackActionMeta(action) {
  return ACTION_META[action] || ACTION_META.sign_in
}

export function getManualTrackDialogCopy(action) {
  const meta = getManualTrackActionMeta(action)
  return {
    badge: meta.badge,
    intent: meta.intent,
    title: meta.title,
    hint: meta.hint,
  }
}

export function getManualTrackSubmitLabel(action) {
  return getManualTrackActionMeta(action).submitLabel
}

// What the backend says about recording the track in iSAMS (`erp_sync`, backend B14). The track itself is
// saved whenever the answer is 200. Returns null for a normal success: ok, skipped, or an older backend
// without the field.
const SYNC_FAILED_FALLBACK = 'Track saved, but it may not have been recorded in iSAMS. Check the iSAMS sync log.'
const NO_PERIOD_FALLBACK = 'Track saved. There is no registration period in iSAMS right now.'

export function getErpSyncNotice(erpSync) {
  if (erpSync?.status !== 'failed') return null
  const message = typeof erpSync.message === 'string' ? erpSync.message.trim() : ''
  // weekends and holidays: nothing to record, so information rather than a warning
  if (erpSync.error_type === 'no_registration_period') return { type: 'info', message: message || NO_PERIOD_FALLBACK }
  return {
    type: 'warning',
    message: message || SYNC_FAILED_FALLBACK,
    logId: erpSync.log_id ?? null,
    errorType: erpSync.error_type ?? null,
  }
}
