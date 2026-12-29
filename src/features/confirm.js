import { ElMessageBox } from 'element-plus'

/**
 * Confirmation before a destructive action. Copy quotes the record and asks a question,
 * e.g. `Delete visitor "Ada Lovelace"?` or `Delete user "j.doe"? This cannot be undone.`
 * Resolves to true when the user confirms, false when they cancel or close the dialog.
 */
export async function confirmDelete(message, { title = 'Confirm' } = {}) {
  try {
    await ElMessageBox.confirm(message, title, {
      type: 'warning',
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonType: 'danger',
      // Focus the dialog, not Delete, so an Enter meant for the page does not delete
      autofocus: false,
    })
    return true
  } catch {
    return false
  }
}
