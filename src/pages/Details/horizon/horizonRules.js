const isTrack = (b) => b.id === 'audio' || b.id === 'subtitles'
const LEADS = ['resume', 'play', 'seerrRequest', 'seerrCancel', 'seerrRequest4k', 'seerrCancel4k']
const KEPT = ['favorite', 'trailer']
const NAMES = { resume: 'Resume', trailer: 'Trailer' }
const ICONS = { resume: 'play', trailer: 'film', seerrRequest: 'ask', seerrRequest4k: 'ask' }

// The strip's actions out of the page's own row of buttons: what starts the title, one button for both
// track pickers, the favourite and the trailer, and the rest behind More. `word` names them.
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
  const draw = (b) => ({ key: b.id, label: label(b), icon: `icons/hz_${icon(b)}.webp` })
  const pick = (ids) => ids.map((id) => buttons.find((b) => b.id === id)).filter(Boolean).map(draw)
  const out = pick(LEADS)
  if (tracks.length) out.push({ key: 'tracks', label: tracks.length > 1 ? word('Audio and subtitles') : tracks[0].label, icon: 'icons/hz_text.webp', behind: tracks })
  out.push(...pick(KEPT))
  const rest = buttons.filter((b) => !isTrack(b) && LEADS.concat(KEPT).indexOf(b.id) < 0)
  if (rest.length) out.push({ key: 'more', label: word('More'), icon: 'icons/hz_more.webp', behind: rest })
  return out
}

const byNumber = (a, b) => (a.IndexNumber || 0) - (b.IndexNumber || 0)

// The rows under the strip, one shown at a time: a show's seasons, the titles a collection holds, then
// more like it, the cast, the extras and the collections it's in. `v` is what Details hands a style.
export const sectionsOf = (v, word) => {
  const it = v.item
  const L = v.lists
  const out = []
  const add = (id, name, kind, items) => items && items.length && out.push({ id, name, kind, items })
  if (it.Type === 'Series') {
    const all = L.seriesEpisodes || []
    ;(L.seasons || []).forEach((sn) => {
      const mine = all.filter((e) => (e.SeasonId ? e.SeasonId === sn.Id : e.ParentIndexNumber === sn.IndexNumber)).sort(byNumber)
      add('season:' + sn.Id, sn.Name, 'episode', mine)
    })
    // Seasons whose episodes haven't come, or can't, open as pages of their own.
    if (!out.length) add('seasons', word('Seasons'), 'season', L.seasons)
    if (!out.length) add('seerrSeasons', word('Seasons'), 'seerrSeason', v.seerrSeasons)
  } else if (it.Type === 'Season' || it.Type === 'Episode') add('episodes', word('Episodes'), 'episode', L.episodes)
  else if (it.Type === 'BoxSet') add('titles', it.Name, 'card', v.collectionItems)
  add('similar', word('More from your library'), 'card', v.similar)
  add('cast', word('Cast'), 'person', v.cast)
  add('extras', v.extrasName, 'extra', v.extras)
  ;(v.collectionSections || []).forEach((c) => add('collection:' + c.id, c.name, 'card', c.items))
  return out
}

// Where a page opens: on the season Next Up is in, else on the first section, and on the card of the
// episode to watch next.
export const openingPlace = (v, sections) => {
  const next = (v.nextUp && v.nextUp[0]) || (v.item.Type === 'Episode' ? v.item : null)
  if (!next) return null
  for (const s of sections) {
    const i = s.kind === 'episode' ? s.items.findIndex((e) => e.Id === next.Id) : -1
    if (i >= 0) return { section: s.id, i }
  }
  return null
}
