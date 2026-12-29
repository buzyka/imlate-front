// The password rule of Admin Users and Profile, with the copy from Design System/readme.md → Validation.
// Returns the first unmet requirement, or '' when the password is acceptable.
export function passwordStrengthError(value) {
  if (!value) return 'Password is required'
  if (value.length < 8) return 'At least 8 characters'
  if (!/[a-z]/.test(value)) return 'Must contain a lowercase letter'
  if (!/[A-Z]/.test(value)) return 'Must contain an uppercase letter'
  if (!/[0-9]/.test(value)) return 'Must contain a digit'
  return ''
}

// Element Plus form-rule validator for a new password field.
export function validatePasswordStrength(_rule, value, callback) {
  const error = passwordStrengthError(value)
  callback(error ? new Error(error) : undefined)
}

// Element Plus form-rule validator for the confirm field; getPassword returns the new password typed above.
export function confirmPasswordValidator(getPassword) {
  return (_rule, value, callback) => {
    if (!value) return callback(new Error('Password confirmation is required'))
    if (value !== getPassword()) return callback(new Error('Passwords do not match'))
    callback()
  }
}
