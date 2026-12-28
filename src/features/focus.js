const FIELD = 'input:not([disabled]):not([type="hidden"]):not([type="file"]), textarea:not([disabled])'
const CONTROL = 'button:not([disabled])'

/**
 * Moves focus into an edit panel after a keyboard Edit: the first enabled field, or the first
 * enabled button when every field is read-only (an imported visitor). The browser scrolls the
 * field into view unless `preventScroll` is set (when the caller already scrolls the panel).
 */
export function focusFirstField(root, { preventScroll = false } = {}) {
  const target = root?.querySelector(FIELD) ?? root?.querySelector(CONTROL)
  target?.focus({ preventScroll })
  return target ?? null
}
