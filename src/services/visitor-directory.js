import api from './api.js'

// Every visitor's id, name and form group, for the visitor suggestions of the iSAMS sync log. Loaded on
// first use and kept for a few minutes, so visitors added or renamed meanwhile show up soon. A failure
// resolves to [] and is tried again next time.
const MAX_AGE_MS = 5 * 60 * 1000

let directory = null
let loadedAt = 0

export function loadVisitorDirectory(now = Date.now()) {
  if (directory && now - loadedAt > MAX_AGE_MS) directory = null
  if (!directory) {
    loadedAt = now
    directory = api
      .get('/visitors')
      .then(({ data }) =>
        (Array.isArray(data) ? data : []).map(({ id, name, surname, form_group }) => ({
          id,
          name,
          surname,
          form_group,
        })),
      )
      .catch(() => {
        directory = null
        return []
      })
  }
  return directory
}
