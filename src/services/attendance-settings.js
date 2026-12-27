import api from './api.js'

// The time of day after which the first sign-in counts as a late arrival (backend default 09:00).
export const DEFAULT_LATE_AFTER = '09:00'

export async function fetchLateAfter() {
  const response = await api.get('/settings/attendance')
  return response.data?.late_after || DEFAULT_LATE_AFTER
}

export async function saveLateAfter(lateAfter) {
  const response = await api.put('/settings/attendance', { late_after: lateAfter })
  return response.data?.late_after || lateAfter
}
