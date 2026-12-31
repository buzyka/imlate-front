// Visitor suggestions of the iSAMS sync log: visitors whose surname or first name contains the text,
// surnames starting with it first, at most `limit`.
const lower = (value) => String(value ?? '').toLowerCase()

export function matchVisitors(visitors, text, limit = 10) {
  const needle = text.trim().toLowerCase()
  if (!needle) return []
  const startsWith = (visitor) => (lower(visitor.surname).startsWith(needle) ? 0 : 1)
  return visitors
    .filter((visitor) => lower(visitor.surname).includes(needle) || lower(visitor.name).includes(needle))
    .sort((a, b) => startsWith(a) - startsWith(b) || String(a.surname ?? '').localeCompare(String(b.surname ?? '')))
    .slice(0, limit)
}

// One suggestion: the name, and what tells namesakes apart (the form group and the visitor ID).
export function toVisitorSuggestion(visitor) {
  const group = visitor.form_group?.trim()
  return {
    id: visitor.id,
    label: `${visitor.surname}, ${visitor.name}`,
    detail: [group, `ID ${visitor.id}`].filter(Boolean).join(' · '),
  }
}
