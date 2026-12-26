import { hzIcon } from '../../../ui/horizon/icons.js'

const isTrack = (b) => b.id === 'audio' || b.id === 'subtitles'
const LEADS = ['resume', 'play', 'seerrRequest', 'seerrCancel', 'seerrRequest4k', 'seerrCancel4k']
const KEPT = ['favorite', 'trailer']
const NAMES = { resume: 'Resume', trailer: 'Trailer' }
const ICONS = { resume: 'play', trailer: 'film', seerrRequest: 'ask', seerrRequest4k: 'ask' }

export const stripActions = (buttons, word) => {
  const tracks = buttons.filter(isTrack)
  const has = (id) => buttons.some((b) => b.id === id)
  const label = (b) => {
    if (b.id === 'play') return has('resume') ? word('Start over') : b.icon === 'play' ? word('Play') : b.label
    if (b.id === 'favorite') return word(b.active ? 'In favourites' : 'Add to favourites')
    return NAMES[b.id] ? word(NAMES[b.id]) : b.label
  }
  const icon = (b) => {
    if (b.id === 'play') return has('resume') ? 'again' : 'play'
    if (b.id === 'favorite') return b.active ? 'check' : 'star'
    return ICONS[b.id] || 'more'
  }
  const draw = (b) => ({ key: b.id, label: label(b), icon: hzIcon(icon(b)) })
  const pick = (ids) => ids.map((id) => buttons.find((b) => b.id === id)).filter(Boolean).map(draw)
  const out = pick(LEADS)
  if (tracks.length) out.push({ key: 'tracks', label: tracks.length > 1 ? word('Audio and subtitles') : tracks[0].label, icon: hzIcon('text'), behind: tracks })
  out.push(...pick(KEPT))
  const rest = buttons.filter((b) => !isTrack(b) && LEADS.concat(KEPT).indexOf(b.id) < 0)
  if (rest.length) out.push({ key: 'more', label: word('More'), icon: hzIcon('more'), behind: rest })
  return out
}

const byNumber = (a, b) => (a.IndexNumber || 0) - (b.IndexNumber || 0)

export const sectionsOf = (details, word) => {
  const it = details.item
  const lists = details.lists
  const out = []
  const add = (id, name, kind, items) => items && items.length && out.push({ id, name, kind, items })
  if (it.Type === 'Series') {
    const all = lists.seriesEpisodes || []
    ;(lists.seasons || []).forEach((sn) => {
      const mine = all.filter((e) => (e.SeasonId ? e.SeasonId === sn.Id : e.ParentIndexNumber === sn.IndexNumber)).sort(byNumber)
      add('season:' + sn.Id, sn.Name, 'episode', mine)
    })
    if (!out.length) add('seasons', word('Seasons'), 'season', lists.seasons)
    if (!out.length) add('seerrSeasons', word('Seasons'), 'seerrSeason', details.seerrSeasons)
  } else if (it.Type === 'Season' || it.Type === 'Episode') add('episodes', word('Episodes'), 'episode', lists.episodes)
  else if (it.Type === 'BoxSet') add('titles', it.Name, 'card', details.collectionItems)
  add('similar', word('More from your library'), 'card', details.similar)
  add('cast', word('Cast'), 'person', details.cast)
  add('extras', details.extrasName, 'extra', details.extras)
  ;(details.collectionSections || []).forEach((c) => add('collection:' + c.id, c.name, 'card', c.items))
  return out
}

export const openingPlace = (details, sections) => {
  const next = (details.nextUp && details.nextUp[0]) || (details.item.Type === 'Episode' ? details.item : null)
  if (!next) return null
  for (const s of sections) {
    const i = s.kind === 'episode' ? s.items.findIndex((e) => e.Id === next.Id) : -1
    if (i >= 0) return { section: s.id, i }
  }
  return null
}
