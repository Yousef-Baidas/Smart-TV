// Self-check for the three rows Home has in the Horizon look:
//   node --conditions=browser src/state/horizonRows.check.mjs
import assert from 'node:assert/strict'
import { stubUnloadable } from '../../scripts/stubUnloadable.mjs'

stubUnloadable()
const store = {}
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] }
globalThis.window = globalThis
globalThis.XMLHttpRequest = class {
  open() {}
  send() {
    this.onerror()
  }
}
const { api } = await import('../services/jellyfinApi.js')
const { loadStrings } = await import('../services/i18n.js')
const { homeRowsKey, homeSections, loadHomeSection, placeholderRow } = await import('./homeRows.js')
const { rowConfigKey } = await import('./browseCache.js')
const { rowName } = await import('../ui/horizon/words.js')
const settings = await import('./settings.js')

const saved = { homeRows: [{ id: 'nextup', enabled: true, order: 0 }, { id: 'latest-media', enabled: true, order: 1 }, { id: 'resume', enabled: false, order: 2 }] }
const ids = (s) => homeSections({ ...saved, ...s }).sections.map((section) => section.id)
assert.deepEqual(ids({ look: 'horizon' }), ['resume', 'recently-added', 'short-films'], 'whatever rows another look was given')
assert.deepEqual(ids({ look: 'horizon', mergeContinueWatchingNextUp: true }), ['continue-nextup', 'recently-added', 'short-films'])
assert.deepEqual(ids({ look: '' }), ['nextup', 'latest-media'], 'the other looks keep the saved rows')
assert.ok(!ids({ look: 'horizon', kidsModeEnabled: true }).includes('short-films'), 'Kids Mode keeps its own')
assert.notEqual(rowConfigKey({ look: 'horizon' }), rowConfigKey({ look: '' }), "rows stored for one look don't answer for another")
settings.update({ look: 'horizon' })
const key = homeRowsKey()
settings.update({ look: '' })
assert.notEqual(homeRowsKey(), key, 'a new look builds the rows again')

const minutes = (n) => n * 60 * 1e7
const libs = [{ Id: 'm', CollectionType: 'movies' }, { Id: 's', CollectionType: 'tvshows' }, { Id: 'a', CollectionType: 'tvshows' }, { Id: 'x', CollectionType: 'music' }]
const latest = {
  m: [{ Id: 'new film', Type: 'Movie', DateCreated: '2026-12-24' }, { Id: 'old film', Type: 'Movie', DateCreated: '2026-12-01' }],
  s: [{ Id: 'e1', Type: 'Episode', SeriesId: 'show', SeriesName: 'Show', DateCreated: '2026-12-20' }, { Id: 'e0', Type: 'Episode', SeriesId: 'show', SeriesName: 'Show', DateCreated: '2026-12-19' }],
  a: [{ Id: 'anime', Type: 'Series', DateCreated: '2020-01-01', DateLastMediaAdded: '2026-12-25' }],
  x: [{ Id: 'album', Type: 'MusicAlbum', DateCreated: '2026-12-25' }],
}
const films = [{ Id: 'long', RunTimeTicks: minutes(138) }, { Id: 'short', RunTimeTicks: minutes(100) }, { Id: 'two hours', RunTimeTicks: minutes(120) }, { Id: 'unknown' }, { Id: 'shorter', RunTimeTicks: minutes(90) }]
let asked
api.getLatest = async (id) => latest[id]
api.getItems = async (params) => {
  if (params.Ids) return { Items: [] }
  asked = params
  return { Items: films }
}
const ctx = { tried: true, hiddenCW: {}, hiddenNU: {}, s: { look: 'horizon' }, charts: [], libs, libsReady: Promise.resolve() }
const [, recent, short] = homeSections({ ...saved, look: 'horizon' }).sections
const read = async (section) => (await loadHomeSection(section, ctx)).map((r) => r.items.map((it) => it.Id))
assert.deepEqual(await read(recent), [['anime', 'new film', 'show', 'old film']], 'every library in one row, newest first, a show once, no music')
assert.deepEqual(await read(short), [['short', 'shorter']])
assert.equal(asked.IncludeItemTypes, 'Movie')

const names = () => [{ id: 'resume' }, recent, short].map((section) => rowName(placeholderRow(section, ctx)))
await loadStrings('en-US')
assert.deepEqual(names(), ['Continue watching', 'Recently added', 'Films under two hours'])
await loadStrings('ar')
assert.deepEqual(names(), ['متابعة المشاهدة', 'أضيف حديثًا', 'أفلام أقل من ساعتين'])
assert.equal(rowName((await loadHomeSection(recent, ctx))[0]), 'أضيف حديثًا', 'and the same once it has loaded')
console.log('horizon rows ok')
process.exit(0)
