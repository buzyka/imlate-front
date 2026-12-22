// Fixed status mapping from the design system (Design System/readme.md → Colour):
// success = signed in, warning = signed out, info = not signed. Never re-map these.
const STATUSES = {
  signed_in: { type: 'success', text: 'Signed in' },
  signed_out: { type: 'warning', text: 'Signed out' },
  not_signed: { type: 'info', text: 'Not signed' },
}

// Unknown or missing values are shown as not signed, like the backend's default.
const lookup = (status) => (Object.hasOwn(STATUSES, status) ? STATUSES[status] : STATUSES.not_signed)

export const getStatusType = (status) => lookup(status).type

export const getStatusText = (status) => lookup(status).text

// Sort order for the Fire report: people in the building first.
export const STATUS_ORDER = Object.freeze({
  signed_in: 1,
  signed_out: 2,
  not_signed: 3,
})
