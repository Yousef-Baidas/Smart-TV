// Horizon's dock: Home, Search, the family's three kinds of title, Requests and Settings each get a cell,
// and More holds everything else the nav offers.
const ANIME = /anime|أنمي|انمي/i
const WIDE_ICONS = { home: 'home', search: 'search', discover: 'ask', settings: 'set' }
const NAMES = { home: 'Home', search: 'Search', discover: 'Requests', settings: 'Settings', shuffle: 'Surprise me', syncplay: 'Watch Parties', calendar: 'Calendar', music: 'Now Playing' }

const icon = (name) => `icons/hz_${name}.webp`

// [entries] are navEntries' and [libraries] one entry per library. [word] names a cell.
export const dockEntries = (entries, libraries, word) => {
  const rest = entries.filter((e) => !e.library && !e.libraries).map((e) => (NAMES[e.key] ? { ...e, label: word(NAMES[e.key]) } : e))
  const libs = libraries.slice()
  const pull = (list, ok) => {
    const i = list.findIndex(ok)
    return i < 0 ? null : list.splice(i, 1)[0]
  }
  const own = (key) => {
    const e = pull(rest, (x) => x.key === key)
    return e && { ...e, icon: icon(WIDE_ICONS[key]) }
  }
  const type = (e) => String(e.library.CollectionType || '').toLowerCase()
  const kind = (key, label, glyph, ok) => {
    const e = pull(libs, ok)
    return e && { ...e, key, label: word(label), icon: icon(glyph) }
  }
  // Anime first, since its library is also one of shows.
  const anime = kind('anime', 'Anime', 'gate', (e) => ANIME.test(e.library.Name || ''))
  const movies = kind('movies', 'Movies', 'film', (e) => type(e) === 'movies')
  const shows = kind('shows', 'Shows', 'tv', (e) => type(e) === 'tvshows')
  const cells = [own('home'), own('search'), movies, shows, anime, own('discover'), own('settings')].filter(Boolean)
  const more = libs.concat(rest, [{ key: 'account', label: word('Switch profile'), icon: 'icons/nav_friends.webp', action: 'account' }])
  return { cells: cells.concat([{ key: 'more', label: word('More'), icon: icon('more') }]), more }
}
