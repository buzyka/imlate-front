import { formatFormGroup } from './form-groups.js'
import { formatScanTime } from './format.js'

// One track of GET /admin-api/visitors/{id}/tracks as a row of the Visitor Activity table.
// Every track not recorded by a terminal is manual and shows who added it and why.
// The direction (sign in / sign out) is deliberately not shown.
export function toActivityRow(track) {
  const source = track.source || {}
  const name = source.name?.trim() || ''
  const time = formatScanTime(track.created_at)

  if (source.type === 'terminal') {
    return { id: track.id, time, manual: false, source: name || 'Unknown terminal', reason: '' }
  }
  return {
    id: track.id,
    time,
    manual: true,
    source: name ? `by ${name}` : '',
    reason: source.reason?.trim() || 'No reason given',
  }
}

// The visitor's details line under the name: form group and visitor type.
export function visitorMeta(visitor) {
  return `${formatFormGroup(visitor.form_group)} · Student: ${visitor.is_student ? 'Yes' : 'No'}`
}
