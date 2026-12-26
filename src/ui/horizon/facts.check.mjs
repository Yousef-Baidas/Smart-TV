// Self-check for the line of facts under a title in the Horizon look, and for a page that Xbox accepts:
//   node --conditions=browser src/ui/horizon/facts.check.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stubUnloadable } from '../../../scripts/stubUnloadable.mjs'

stubUnloadable()
const { loadStrings } = await import('../../services/i18n.js')
const { factsOf } = await import('./facts.js')

const MIN = 600000000
const now = new Date(2026, 11, 21, 12, 0).getTime()
const film = { Type: 'Movie', ProductionYear: 2016, RunTimeTicks: 130 * MIN, Genres: ['Animation', 'Drama', 'Romance'] }
const halfway = { ...film, RunTimeTicks: 129.6 * MIN, UserData: { PlaybackPositionTicks: 19.4 * MIN } }
const show = { Type: 'Series', ProductionYear: 2021, ChildCount: 2, RunTimeTicks: 41 * MIN, UserData: { PlayedPercentage: 50 }, Genres: ['Animation', 'Crime'] }

assert.deepEqual(factsOf(film, now), ['2016', '2 hr 10 min', 'Animation, Drama'])
assert.deepEqual(factsOf(halfway, now), ['2016', '2 hr 10 min', '1 hr 50 min left', 'Ends at 1:50 PM'], 'what is left is rounded once')
assert.deepEqual(factsOf(show, now), ['2021', 'Animation, Crime'], 'a show has no time left')
assert.deepEqual(factsOf({ Type: 'Series' }, now), ['Series'])
assert.deepEqual(factsOf({ Type: 'Movie', UserData: { PlayedPercentage: 50 } }, now), [], 'no length, no time left')

globalThis.XMLHttpRequest = class {
  open() {}
  send() {
    this.responseText = '{}'
    this.onload()
  }
}
await loadStrings('ar')
assert.deepEqual(factsOf(film, now), ['2016', 'ساعتان و10 دقائق', 'رسوم متحركة، دراما'])
assert.deepEqual(factsOf({ ...show, Genres: ['Western'] }, now), ['2021', 'Western'], 'a genre without an Arabic word keeps its own')

assert.ok(!/<script>/.test(readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')), "Xbox's policy refuses a page with an inline script")
console.log('facts ok')
