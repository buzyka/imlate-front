// Fixed status mapping from the design system (Design System/readme.md → Colour):
// success = signed in, warning = signed out, info = not signed. Never re-map these.
// `order` sorts the Fire report: people in the building first.
// `rowClass` is the whole-row wash in the Fire report (global.css).
const STATUSES = {
  signed_in: { key: 'signed_in', type: 'success', text: 'Signed in', order: 1, rowClass: 'signed-in-row' },
  signed_out: { key: 'signed_out', type: 'warning', text: 'Signed out', order: 2, rowClass: 'signed-out-row' },
  not_signed: { key: 'not_signed', type: 'info', text: 'Not signed', order: 3, rowClass: 'not-signed-row' },
}

// Unknown or missing values are shown as not signed, like the backend's default.
const lookup = (status) => (Object.hasOwn(STATUSES, status) ? STATUSES[status] : STATUSES.not_signed)

export const getStatusType = (status) => lookup(status).type

export const getStatusText = (status) => lookup(status).text

// Same fallback as the tag, so an unknown status sorts with not signed instead of giving NaN.
export const getStatusOrder = (status) => lookup(status).order

// The status the tag shows, so counters agree with it: unknown values count as not_signed.
export const getStatusKey = (status) => lookup(status).key

export const getStatusRowClass = (status) => lookup(status).rowClass
