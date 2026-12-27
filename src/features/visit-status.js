// Fixed status mapping from the design system (Design System/readme.md → Colour):
// success = signed in, warning = signed out, info = not signed. Never re-map these.
// `rowClass` is the whole-row wash in the Fire list (global.css). The order (people in the building
// first) and the counts come from the backend.
const STATUSES = {
  signed_in: { type: 'success', text: 'Signed in', rowClass: 'signed-in-row' },
  signed_out: { type: 'warning', text: 'Signed out', rowClass: 'signed-out-row' },
  not_signed: { type: 'info', text: 'Not signed', rowClass: 'not-signed-row' },
}

// Unknown or missing values are shown as not signed, like the backend's default.
const lookup = (status) => (Object.hasOwn(STATUSES, status) ? STATUSES[status] : STATUSES.not_signed)

export const getStatusType = (status) => lookup(status).type

export const getStatusText = (status) => lookup(status).text

// Same fallback as the tag, so an unknown status is washed like not signed.
export const getStatusRowClass = (status) => lookup(status).rowClass
