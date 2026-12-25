// Self-check for the ground's colors through a day and for what a title's page offers in the Horizon look:
//   node --conditions=browser src/ui/horizon/horizon.check.mjs
import assert from 'node:assert/strict'
import { contrastRatio } from '../../theme/themeSpec.js'
import { openingPlace, sectionsOf, stripActions } from '../../pages/Details/horizon/horizonRules.js'
import { GROUNDS, groundOf } from './grounds.js'

const at = (h) => new Date(2026, 11, 21, 0, h * 60).getTime()
const sun = { rise: at(6.5), set: at(16.5) }
const day = [2, 6, 7, 12, 16, 22]
assert.deepEqual(day.map((h) => groundOf(null, at(h), sun)), ['night', 'dawn', 'dawn', 'day', 'dusk', 'night'])
assert.deepEqual(day.map((h) => groundOf('rain', at(h), sun)), ['night', 'grey', 'grey', 'rain', 'grey', 'night'], 'weather colors the light hours')
assert.deepEqual(day.map((h) => groundOf('dust', at(h), sun)), ['dusty', 'dusty', 'dusty', 'dust', 'dusty', 'dusty'])
Object.keys(GROUNDS).forEach((k) => {
  const g = GROUNDS[k]
  const reads = (ink, fill, least) => assert.ok(contrastRatio('#FF' + ink.slice(1), '#FF' + fill.slice(1)) >= least, `${k}: ${ink} on ${fill}`)
  ;[g.a, g.b, g.dock].forEach((fill) => {
    reads(g.ink, fill, 4.5)
    reads(g.ink2, fill, 4.5)
    reads(g.focus, fill, 3)
  })
  reads(g.on, g.focus, 4.5)
})

const same = (w) => w
const button = (id, more) => ({ id, icon: id, label: id, ...more })
const row = ['resume', 'play', 'audio', 'subtitles', 'favorite', 'trailer', 'watched', 'playlist'].map((id) => button(id, id === 'play' ? { icon: 'play' } : null))
const strip = stripActions(row, same)
assert.deepEqual(strip.map((a) => a.label), ['Resume', 'Start over', 'Audio and subtitles', 'Add to favourites', 'Trailer', 'More'])
assert.deepEqual(strip[2].behind.map((b) => b.id), ['audio', 'subtitles'])
assert.deepEqual(strip[5].behind.map((b) => b.id), ['watched', 'playlist'])
assert.deepEqual(stripActions([button('play', { icon: 'play' })], same).map((a) => a.label), ['Play'], 'nothing watched starts with Play')
assert.deepEqual(stripActions([button('seerrRequest', { label: 'Request' })], same).map((a) => a.key), ['seerrRequest'])

const episode = (Id, SeasonId, IndexNumber) => ({ Id, SeasonId, IndexNumber, Type: 'Episode' })
const show = {
  item: { Type: 'Series' },
  lists: { seasons: [{ Id: 's1', Name: 'Season 1' }, { Id: 's2', Name: 'Season 2' }], seriesEpisodes: [episode('e2', 's1', 2), episode('e1', 's1', 1), episode('e3', 's2', 1)] },
  similar: [{ Id: 'x' }], cast: [], nextUp: [{ Id: 'e3' }],
}
const sections = sectionsOf(show, same)
assert.deepEqual(sections.map((s) => s.name), ['Season 1', 'Season 2', 'More from your library'], 'an empty section is left out')
assert.deepEqual(sections[0].items.map((e) => e.Id), ['e1', 'e2'], 'episodes run in order')
assert.deepEqual(openingPlace(show, sections), { section: 'season:s2', i: 0 }, 'a show opens on the episode to watch next')
assert.equal(openingPlace({ item: { Type: 'Movie' } }, sections), null)
console.log('horizon ok')
