// Visitor photos: the backend stores a path relative to its own origin, or a full URL.
const BACKEND_BASE = import.meta.env.VITE_BACKEND_URL || ''

// No-image placeholder (inline SVG data URI). Its fills stay literal: CSS variables do not resolve inside an image.
const NO_IMAGE_SRC =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
      '<rect width="80" height="80" fill="#e0e0e0" rx="40"/>' +
      '<text x="40" y="46" text-anchor="middle" fill="#999" font-size="11" font-family="sans-serif">No image</text>' +
      '</svg>',
  )

// The photo to show for a visitor: their image (relative paths resolved against the backend), or the placeholder.
export function visitorImageSrc(path) {
  if (!path) return NO_IMAGE_SRC
  if (path.startsWith('http')) return path
  return BACKEND_BASE + path
}
