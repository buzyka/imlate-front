// Fixed status mapping from the design system (Design System/readme.md → Colour):
// success = signed in, warning = signed out, info = not signed. Never re-map these.
// `order` sorts the Fire report: people in the building first.
const STATUSES = {
  signed_in: { type: 'success', text: 'Signed in', order: 1 },
  signed_out: { type: 'warning', text: 'Signed out', order: 2 },
  not_signed: { type: 'info', text: 'Not signed', order: 3 },
}

// Unknown or missing values are shown as not signed, like the backend's default.
const lookup = (status) => (Object.hasOwn(STATUSES, status) ? STATUSES[status] : STATUSES.not_signed)

export const getStatusType = (status) => lookup(status).type

export const getStatusText = (status) => lookup(status).text

// Same fallback as the tag, so an unknown status sorts with not signed instead of giving NaN.
export const getStatusOrder = (status) => lookup(status).order
