// node --conditions=browser src/ui/sky/sky.check.mjs
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { dayTimes, moonAt, standing, sunAt } from './sun.js'
import { KINDS, fresh, kindOf, toReading } from './reading.js'
import { STRIPS, cloudLook, colorsOf, landLook, mistLook, sunSpot, toneOf } from './light.js'
import { skyPictures } from './paint.js'
import { FALLING, MISTS, drift, fall, flash, moveAll, stepOf, twinkle } from './motion.js'

const MIN = 60000
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not within ${by} of ${b}`)
const utc = (s) => Date.parse(s)

// Declination and latitude alone give these: 90 - 31.95 + 23.44 at noon in June, 90 - 31.95 - 23.44 in
// December, and a day of about 14 h 13 and 10 h 4.
const summer = dayTimes(utc('2026-06-21T09:00Z'))
const winter = dayTimes(utc('2026-12-21T09:00Z'))
near(sunAt((summer.rise + summer.set) / 2).alt, 81.5, 0.3, 'June noon')
near(sunAt((winter.rise + winter.set) / 2).alt, 34.6, 0.3, 'December noon')
near((summer.set - summer.rise) / MIN, 14 * 60 + 13, 4, 'the longest day')
near((winter.set - winter.rise) / MIN, 10 * 60 + 4, 4, 'the shortest day')
// Noon by the sun is 12:36 less the equation of time, on Jordan's clock.
near((winter.rise + winter.set) / 2, utc('2026-12-21T09:34Z'), 3 * MIN, 'December noon, on the clock')
for (const [t, up] of [[summer.rise, 1], [winter.set, -1]]) {
  assert.equal(t % MIN, 0, 'the sun is up or down by a whole minute')
  assert.ok((sunAt(t).alt + 0.833) * up >= 0 && (sunAt(t - MIN).alt + 0.833) * up < 0, 'and by no earlier one')
}
assert.equal(dayTimes(utc('2026-12-25T09:00Z')).set, utc('2026-12-25T14:39Z'), 'sunset on the picked page')
assert.ok(sunAt(summer.rise).ha < 0 && sunAt(summer.set).ha > 0)
// Midnight in Amman is 21:00 UTC, where the day turns.
assert.equal(dayTimes(utc('2026-12-21T20:59Z')).rise, winter.rise)
assert.ok(dayTimes(utc('2026-12-21T21:00Z')).rise > winter.set)
near(standing(summer.rise).dayFrac, 0, 0.01, 'the day starts at sunrise')
near(standing(winter.set).dayFrac, 1, 0.01, 'and ends at sunset')

// The eclipses of 12 August 2026 (new, 17:46 UTC) and 28 August 2026 (full, 04:13 UTC).
assert.ok(moonAt(utc('2026-08-12T17:46Z')).lit < 0.01, 'new moon')
assert.ok(moonAt(utc('2026-08-28T04:13Z')).lit > 0.99, 'full moon')
assert.ok(moonAt(utc('2026-08-20T12:00Z')).waxing && !moonAt(utc('2026-09-04T12:00Z')).waxing)

const CODES = {
  clear: [0, 1], cloud: [2], overcast: [3], fog: [45, 48],
  rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82],
  snow: [71, 73, 75, 77, 85, 86], storm: [95, 96, 97, 99],
}
Object.keys(CODES).forEach((kind) =>
  CODES[kind].forEach((code) => {
    assert.equal(kindOf(code), kind, `code ${code}`)
    assert.equal(kindOf(code, 400, 2), ['clear', 'cloud', 'overcast'].includes(kind) ? 'dust' : kind, `thick dust with ${code}`)
  }),
)
;[null, undefined, 4, 98, 100, NaN].forEach((code) => assert.equal(kindOf(code, 400, 2), null, `no such code: ${code}`))
;[[100, 0.5, 'dust'], [99.9, 0.5, 'clear'], [100, 0.49, 'clear'], [300, null, 'clear'], [null, 2, 'clear'], [undefined, undefined, 'clear']].forEach(([dust, aod, want]) =>
  assert.equal(kindOf(0, dust, aod), want, `dust ${dust}, haze ${aod}`),
)

const now = utc('2026-12-25T10:00Z')
const answer = (t, code) => ({ current: { temperature_2m: t, weather_code: code } })
const dusty = { current: { dust: 260, aerosol_optical_depth: 1.1 } }
assert.deepEqual(toReading(answer(13.4, 2), null, now), { tempC: 13, kind: 'cloud', place: 'Amman', at: now })
assert.equal(toReading(answer(21, 0), dusty, now).kind, 'dust')
assert.ok(Object.is(toReading(answer(-0.3, 71), null, now).tempC, 0), 'never minus zero')
;[null, {}, { error: true }, answer(null, null), answer(20, null), answer(null, 0), answer(20, 4)].forEach((a) => assert.equal(toReading(a, dusty, now), null))
const r = toReading(answer(9, 61), null, now)
assert.equal(fresh(r, now + 180 * MIN - 1000), r, 'just under three hours')
assert.equal(fresh(r, now + 180 * MIN), null, 'three hours old')
assert.equal(fresh(r, now - MIN), r, 'the clock was set back a minute')
assert.equal(fresh(r, now - 60 * MIN), null, 'a reading from the future')
;[null, {}, 'x', { ...r, kind: 'hail' }, { ...r, tempC: null }].forEach((bad) => assert.equal(fresh(bad, now), null))

// Every weather at every hour asks only for pictures that are there, in colors that are colors.
const pictures = new Set()
const numbers = (v) => (Array.isArray(v) ? v.forEach(numbers) : typeof v === 'number' && assert.ok(isFinite(v)))
KINDS.forEach((kind) => {
  for (let m = 0; m < 1440; m += 5) {
    for (const rtl of [false, true]) {
      const s = { kind, rtl, ...standing(now + m * MIN) }
      const c = colorsOf(s)
      const land = landLook(s, c)
      numbers([c, mistLook(s), land.f, land.dusk, land.spill])
      if (STRIPS[kind]) {
        numbers(cloudLook(s, c))
        ;['a', 'h', 'l'].forEach((p) => pictures.add(`${STRIPS[kind]}-${p}`))
      }
      pictures.add(land.a).add(land.b)
      skyPictures(s).forEach((name) => pictures.add(name))
      assert.ok(sunSpot(s).y > 20, 'the sun stays on the picture')
    }
  }
})
Object.values(FALLING).forEach((names) => names.forEach((name) => pictures.add(name)))
pictures.add('mist-a').add('twinkle').add('flash')
pictures.forEach((name) => assert.ok(existsSync(new URL(`../../../public/sky/${name}.webp`, import.meta.url)), `public/sky/${name}.webp`))

// Dark text goes over pale weather by day and nowhere else.
KINDS.forEach((kind) => {
  assert.equal(toneOf(kind, 30), kind === 'fog' || kind === 'snow' ? 'dark' : 'light')
  assert.equal(toneOf(kind, -20), 'light')
})
// An overcast noon is darkened, and its night isn't.
const noon = { kind: 'overcast', ...standing(winter.rise + (winter.set - winter.rise) / 2) }
const night = { kind: 'overcast', ...standing(utc('2026-12-21T21:00Z')) }
near(landLook(noon, colorsOf(noon)).shade, 0.45, 0.001, 'overcast noon')
assert.equal(landLook(night, colorsOf(night)).shade, 0)

// A lap ends on the picture it began with, and few things move.
KINDS.forEach((kind) => {
  const falls = FALLING[kind] || []
  const count = (STRIPS[kind] ? 1 : 0) + (MISTS[kind] || []).length + falls.length + (kind === 'storm' ? 1 : 0) + (kind === 'clear' || kind === 'cloud' ? 1 : 0)
  assert.ok(count <= 6, `${kind} moves ${count} things`)
  assert.ok(stepOf(kind) >= 33)
})
const node = { x: 0, y: 0, alpha: 1 }
const at = (m, t) => (moveAll([m], t), { ...node })
const rain = fall(node, 'rain-far')
near(at(rain, 239.999).y, 0, 0.01, 'the rain falls one period')
near(at(rain, 239.999).x, -16, 0.01, 'and leans one slant')
near(at(rain, 240).y, -112, 0.01, 'then starts over')
near(at(drift(node, 'cloud'), 210000).x, -960, 0.01, 'clouds drift left')
near(at(drift(node, 'dust'), 1).x, -1920, 0.1, 'dust blows right')
near(at(twinkle(node), 0).alpha, 0.35, 0.001, 'stars breathe from faint')
near(at(twinkle(node), 6000).alpha, 1, 0.001, 'to bright')
let brightest = 0
for (let t = 0; t < 39000; t += 10) brightest = Math.max(brightest, at(flash(node), t).alpha)
near(brightest, 0.5, 0.01, 'lightning stays soft')
assert.equal(at(flash(node), 5000).alpha, 0)
console.log('sky ok')
