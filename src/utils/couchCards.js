// What Couch TV, the family's home screen on the same TV, is told about this library: up to ten titles to go on
// with and the ten newest. Only what a card shows. No login, server id or user id goes along.
const MAX = 10
// What Jellyfin and Emby use out of the box: earlier or later than this and a stop leaves nothing to resume.
const RESUME_FROM = 0.05
const RESUME_TO = 0.9
const IMAGE_PARAMS = ['fillHeight', 'fillWidth', 'quality', 'tag', 'format']
const KINDS = { Movie: 'movie', Episode: 'episode', Series: 'series' }

// A picture's address goes along only when it has nothing in it but the picture.
export const plainImage = (url) => {
  const m = /^https?:\/\/[^/?#@]+\/[^?#@]*(?:\?([^#]*))?$/i.exec(url || '')
  if (!m) return null
  const extra = (m[1] || '').split('&').filter(Boolean).some((part) => IMAGE_PARAMS.indexOf(part.split('=')[0]) < 0)
  return extra ? null : url
}

const progressOf = (data) => Math.round(Math.max(0, Math.min(100, (data && data.PlayedPercentage) || 0)) * 10) / 1000

export const cardOf = (item, image) => {
  const kind = item && item.Id && KINDS[item.Type]
  const title = kind && ((kind === 'episode' && item.SeriesName) || item.Name)
  if (!title) return null
  const played = Date.parse((item.UserData && item.UserData.LastPlayedDate) || '')
  const card = { id: String(item.Id), kind, title: String(title).slice(0, 200), progress: progressOf(item.UserData), played: played || 0, image: plainImage(image) }
  if (kind === 'episode') {
    if (item.ParentIndexNumber != null) card.season = item.ParentIndexNumber
    if (item.IndexNumber != null) card.episode = item.IndexNumber
  }
  return card
}

const cards = (items, imageOf) => (items || []).map((item) => cardOf(item, imageOf(item))).filter(Boolean)

export const handover = (resume, recent, imageOf, at) => ({
  v: 1,
  at,
  resume: cards(resume, imageOf).sort((a, b) => b.played - a.played).slice(0, MAX),
  recent: cards(recent, imageOf).map((card) => ({ ...card, progress: 0 })).slice(0, MAX),
})

// The list as it stands once `card` stops at `position` of `length`, for a moment too short to ask the server.
export const stoppedAt = (list, card, position, length, at) => {
  const resume = list.resume.filter((c) => c.id !== card.id)
  const progress = length > 0 ? position / length : 0
  if (progress >= RESUME_FROM && progress < RESUME_TO) resume.unshift({ ...card, progress: Math.round(progress * 1000) / 1000, played: at })
  return { ...list, at, resume: resume.slice(0, MAX) }
}
