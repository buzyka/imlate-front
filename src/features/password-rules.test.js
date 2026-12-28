import { test } from 'vitest'
import assert from 'node:assert/strict'
import { confirmPasswordValidator, passwordStrengthError, validatePasswordStrength } from './password-rules.js'

test('passwordStrengthError: names the first unmet requirement', () => {
  assert.equal(passwordStrengthError(''), 'Password is required')
  assert.equal(passwordStrengthError('Short1'), 'At least 8 characters')
  assert.equal(passwordStrengthError('ALLUPPERCASE1'), 'Must contain a lowercase letter')
  assert.equal(passwordStrengthError('alllowercase1'), 'Must contain an uppercase letter')
  assert.equal(passwordStrengthError('NoDigitsHere'), 'Must contain a digit')
  assert.equal(passwordStrengthError('Valid1234'), '')
})

test('validatePasswordStrength: passes an Error for an unmet rule and nothing for a good password', () => {
  const results = []
  validatePasswordStrength(null, 'short', (error) => results.push(error?.message))
  validatePasswordStrength(null, 'Valid1234', (error) => results.push(error))
  assert.deepEqual(results, ['At least 8 characters', undefined])
})

test('confirmPasswordValidator: required, then it must match the current new password', () => {
  let password = 'Valid1234'
  const validate = confirmPasswordValidator(() => password)
  const results = []
  const collect = (error) => results.push(error?.message)
  validate(null, '', collect)
  validate(null, 'Other1234', collect)
  validate(null, 'Valid1234', collect)
  password = 'Changed123'
  validate(null, 'Valid1234', collect)
  assert.deepEqual(results, [
    'Password confirmation is required',
    'Passwords do not match',
    undefined,
    'Passwords do not match',
  ])
})
