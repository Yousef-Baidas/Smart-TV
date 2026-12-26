import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const code = readFileSync(new URL('./start.js', import.meta.url), 'utf8')
const PLACE = '46,352,644,352,272,7'
const TITLES = 'a,b,c,d,e'

const element = () => ({
  style: {},
  children: [],
  get firstChild() {
    return this.children[0]
  },
  appendChild(c) {
    c.parentNode = this
    this.children.push(c)
    return c
  },
  removeChild(c) {
    this.children.splice(this.children.indexOf(c), 1)
  },
  animate() {},
})

const start = (place = PLACE, hours = '0-1440', kept = place && [hours, 'data:whole', place, 'data:row', 'data:lit', 'a%7Cb,c', TITLES].join(' '), body = element()) => {
  // Node leaves a stopped event stopped when it's sent again, where a page starts it afresh.
  const heard = []
  const window = {
    addEventListener: (type, fn) => heard.push([type, fn]),
    removeEventListener: (type, fn) => heard.splice(heard.findIndex((h) => h[0] === type && h[1] === fn), 1),
    dispatchEvent(e) {
      let stopped = false
      e.stopImmediatePropagation = () => (stopped = true)
      heard.slice().forEach(([type, fn]) => type === e.type && !stopped && fn(e))
    },
  }
  const waiting = []
  const timers = []
  const draw = () => waiting.splice(0).forEach((fn) => fn())
  const document = { body, createElement: element }
  const localStorage = { getItem: () => kept }
  const asked = []
  class XMLHttpRequest {
    open(method, src) {
      this.response = src
    }
    send() {
      asked.push(this)
    }
  }
  const page = { window, document, localStorage, XMLHttpRequest, Image: function () { return element() } }
  page.requestAnimationFrame = (fn) => waiting.push(fn)
  page.setTimeout = (fn, ms) => (ms ? timers.push([fn, ms]) : waiting.push(fn))
  page.createImageBitmap = window.createImageBitmap = async (blob, how) => how.premultiplyAlpha + ' ' + blob
  new Function(...Object.keys(page), code)(...Object.values(page))

  const got = []
  const hear = (e) => got.push((e.type === 'keyup' ? '-' : '') + e.keyCode + (e.repeat ? 'r' : ''))
  window.addEventListener('keydown', hear)
  window.addEventListener('keyup', hear)
  const send = (type, keyCode, repeat = false) => window.dispatchEvent({ type, keyCode, repeat, target: window })
  const press = (...codes) => codes.forEach((c) => (send('keydown', c), send('keyup', c)))
  const lit = () => {
    const strip = body.firstChild.children[1]
    return strip.style.visibility === 'visible' ? strip.children[1].style.left : null
  }
  const still = window.__moonfinStill
  const pointed = []
  const hand = (row = TITLES, then = still.end) => still.hand((id) => row.split(',').includes(id) && !!pointed.push(id), then)
  return { still, asked, up: () => body.children.length > 0, got, send, press, lit, draw, timers, pointed, hand }
}

let s = start()
assert.deepEqual(s.still.pictures.map((p) => p.src), ['a|b', 'c'])
s.asked.forEach((xhr) => xhr.onload())
assert.deepEqual(await Promise.all(s.still.pictures.map((p) => p.bitmap)), ['premultiply a|b', 'premultiply c'])
s.press(39, 39, 37)
assert.equal(s.lit(), '398px')
assert.deepEqual(s.got, [])
s.hand()
assert.deepEqual([s.pointed, s.got, s.up()], [['b'], [], false], 'arrows leave focus on the lit title')
s.press(39)
assert.deepEqual(s.got, ['39', '-39'])

s = start('1522,-352,644,352,272,7')
s.press(39)
assert.equal(s.lit(), null)
s.press(37)
assert.equal(s.lit(), '1170px')

s = start()
s.press(39, 39, 39, 39, 39, 37)
assert.equal(s.lit(), '1454px')
s = start()
s.press(39, 40, 39)
assert.equal(s.lit(), '398px')
let shown = false
s.hand(TITLES, () => (shown = true))
assert.deepEqual([shown, s.up()], [false, true])
s.draw()
s.draw()
assert.equal(s.up(), false)
assert.deepEqual([s.pointed, s.got], [['b'], ['40', '-40', '39', '-39']], 'what the picture cannot follow is left to Home')

s = start()
s.press(39, 13)
s.hand('x,b,a')
assert.deepEqual([s.pointed, s.got], [['b'], ['13', '-13']], 'OK opens the lit title wherever it moved')
s = start()
s.press(39, 13)
s.hand('a,c')
assert.deepEqual([s.pointed, s.got], [[], []], 'OK on a title that is gone opens nothing')
s = start()
s.press(13)
s.hand('')
assert.deepEqual(s.got, [], 'an emptied library opens nothing')
s = start()
s.hand('x,y')
assert.deepEqual([s.pointed, s.up()], [[], false], 'with nothing pressed Home keeps its own place')

s = start()
s.send('keydown', 39)
for (let i = 0; i < 6; i++) s.send('keydown', 39, true)
s.hand()
assert.deepEqual([s.pointed, s.got], [['e'], ['39r']])
s.send('keyup', 39)
for (let i = 0; i < 4; i++) s.draw()
assert.deepEqual(s.got, ['39r', '39r', '39r', '-39'])

s = start()
s.hand(TITLES, () => {})
s.press(39)
assert.deepEqual([s.lit(), s.got], ['398px', ['39', '-39']])

s = start()
s.press(39, 13)
s.still.end()
assert.deepEqual([s.up(), s.got], [false, []])

s = start()
s.press(39, 13)
assert.deepEqual(s.timers.map(([, ms]) => ms), [10000])
s.timers[0][0]()
s.hand()
assert.deepEqual([s.up(), s.got], [false, []], 'OK does not fire once the picture has given up')

const body = element()
assert.throws(() => start(PLACE, '', `0-1440 data:whole ${PLACE} data:row data:lit %E0%A4%A ${TITLES}`, body), URIError)
assert.equal(body.children.length, 0, 'a damaged picture is never put up')
assert.equal(start('46,x').still, undefined)

const later = (new Date().getHours() * 60 + 120) % 1440
assert.equal(start(PLACE, later + '-' + ((later + 1) % 1440)).still, undefined)
assert.equal(start(null).still, undefined)
assert.equal(start(null, '', '0-1440,data:whole').still, undefined)
console.log('start ok')
