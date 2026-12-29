import { test } from 'vitest'
import assert from 'node:assert/strict'

import { visitorImageSrc } from './visitor-image.js'

test('a visitor photo: full URLs stay, relative paths go to the backend, none gives the placeholder', () => {
  assert.equal(visitorImageSrc('https://cdn.example.test/a.jpg'), 'https://cdn.example.test/a.jpg')
  // VITE_BACKEND_URL is not set in tests, so the path stays relative to the app origin
  assert.equal(
    visitorImageSrc('/storage/visitors/7.jpg'),
    `${import.meta.env.VITE_BACKEND_URL || ''}/storage/visitors/7.jpg`,
  )
  assert.match(visitorImageSrc(''), /^data:image\/svg\+xml,/)
  assert.match(decodeURIComponent(visitorImageSrc(null)), /No image/)
})
