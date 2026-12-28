import api from './api.js'

// Every track of one visitor on one day (YYYY-MM-DD), oldest first.
export async function getVisitorTracks(visitorId, date) {
  const { data } = await api.get(`/visitors/${visitorId}/tracks`, { params: { date } })
  return data.tracks
}
