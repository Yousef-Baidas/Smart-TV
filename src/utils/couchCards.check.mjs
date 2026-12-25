// Self-check for couchCards.js: node --conditions=browser src/utils/couchCards.check.mjs
import assert from 'node:assert/strict'
import { cardOf, handover, plainImage, stoppedAt } from './couchCards.js'

const TOKEN = 'secret-token-value'
const pic = 'http://10.0.0.5:8096/Items/a/Images/Thumb?fillHeight=182&fillWidth=324&quality=90&tag=abc&format=jpg'
assert.equal(plainImage(pic), pic)
assert.equal(plainImage(`${pic}&api_key=${TOKEN}`), null)
assert.equal(plainImage(`${pic}&ApiKey=${TOKEN}`), null)
assert.equal(plainImage(`http://user:${TOKEN}@10.0.0.5/Items/a/Images/Thumb`), null)
assert.equal(plainImage('data:image/png;base64,AAAA'), null)
assert.equal(plainImage(null), null)

const episode = {
  Id: 'e1', Type: 'Episode', Name: 'Pilot', SeriesName: 'A show', SeriesId: 's1', ServerId: 'srv', ParentIndexNumber: 0, IndexNumber: 4,
  UserData: { PlayedPercentage: 41.234, LastPlayedDate: '2026-12-24T20:00:00Z', Key: TOKEN }, Overview: 'x',
}
assert.deepEqual(cardOf(episode, pic), {
  id: 'e1', kind: 'episode', title: 'A show', season: 0, episode: 4, progress: 0.412, played: Date.parse('2026-12-24T20:00:00Z'), image: pic,
})
assert.equal(cardOf({ Id: 'a1', Type: 'Audio', Name: 'Song' }, null), null, 'nothing but films, episodes and shows')
assert.equal(cardOf({ Id: 'm0', Type: 'Movie' }, null), null, 'no name, no card')

const film = (n) => ({ Id: `m${n}`, Type: 'Movie', Name: `Film ${n}`, UserData: { PlayedPercentage: 50, LastPlayedDate: new Date(1e12 + n * 1000).toISOString() } })
const list = handover([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(film), [film(20)], () => pic, 5)
assert.equal(list.resume.length, 10)
assert.deepEqual(list.resume.slice(0, 2).map((c) => c.id), ['m12', 'm11'], 'newest first')
assert.equal(list.recent[0].progress, 0)
assert.deepEqual(handover(undefined, null, () => null, 5), { v: 1, at: 5, resume: [], recent: [] })
const text = JSON.stringify(handover([episode], [episode], () => `${pic}&api_key=${TOKEN}`, 5))
assert.equal(text.indexOf(TOKEN), -1)
assert.equal(text.indexOf('srv'), -1)

// Leaving in the middle of a title puts it first, and one that ran to its credits is gone.
const mid = stoppedAt(list, list.resume[3], 30, 60, 99)
assert.deepEqual([mid.resume[0].id, mid.resume[0].progress, mid.resume[0].played, mid.resume.length, mid.at], ['m9', 0.5, 99, 10, 99])
assert.equal(stoppedAt(list, list.resume[3], 58, 60, 99).resume.some((c) => c.id === 'm9'), false)
assert.equal(stoppedAt(list, list.resume[3], 1, 60, 99).resume.some((c) => c.id === 'm9'), false)
assert.equal(stoppedAt(list, cardOf(film(40), pic), 30, 60, 99).resume[0].id, 'm40')
console.log('couchCards ok')
