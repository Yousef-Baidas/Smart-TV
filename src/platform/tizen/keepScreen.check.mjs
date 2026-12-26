// Self-check that the TV stays on for as long as Moonfin is in front, whatever it shows:
//   node --conditions=browser src/platform/tizen/keepScreen.check.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { stubUnloadable } from '../../../scripts/stubUnloadable.mjs'

stubUnloadable()
registerHooks({
  resolve: (spec, ctx, next) => next(spec.startsWith('@moonfin/app/src/') ? new URL('../../' + spec.slice(17) + '.js', import.meta.url).href : spec, ctx),
})
const config = readFileSync(new URL('../../../packaging/tizen/config.xml', import.meta.url), 'utf8')
const target = () => {
  const on = {}
  return {
    addEventListener: (name, fn) => (on[name] = on[name] || []).push(fn),
    removeEventListener: (name, fn) => (on[name] = (on[name] || []).filter((f) => f !== fn)),
    fire: (name) => (on[name] || []).slice().forEach((fn) => fn({})),
  }
}
globalThis.window = Object.assign(globalThis, target())
globalThis.document = Object.assign(target(), { hidden: false })
// The TV refuses the screen lock to a package that doesn't ask for it.
let allowed = config.includes('http://tizen.org/privilege/power')
const tv = { locked: false, saver: true }
const refuse = () => {
  if (!allowed) throw new Error('SecurityError')
}
window.tizen = {
  power: {
    request: (resource, state) => {
      refuse()
      assert.deepEqual([resource, state], ['SCREEN', 'SCREEN_NORMAL'])
      tv.locked = true
    },
    release: () => {
      refuse()
      tv.locked = false
    },
  },
}
globalThis.webapis = { appcommon: { AppCommonScreenSaverState: { SCREEN_SAVER_ON: 1, SCREEN_SAVER_OFF: 0 }, setScreenSaver: (state) => (tv.saver = state === 1) } }
let tick = null
globalThis.setInterval = (fn) => ((tick = fn), 1)
globalThis.clearInterval = () => (tick = null)
const video = await import('./video.js')
const AWAKE = { locked: true, saver: false }
const ASLEEP = { locked: false, saver: true }
const hide = (hidden) => {
  document.hidden = hidden
  document.fire('visibilitychange')
}

const stop = video.setupTizenLifecycle(() => {})
assert.deepEqual(tv, AWAKE, 'from the moment the app starts')
await video.keepScreenOn(true)
await video.keepScreenOn(false)
assert.deepEqual(tv, AWAKE, 'a paused film or a closed trailer lets nothing go')
tv.saver = true
tick()
assert.equal(tv.saver, false, 'the screensaver is kept off while nobody presses a key')
hide(true)
assert.deepEqual([tv, tick], [ASLEEP, null], 'another app in front gets the TV back as it was')
hide(false)
assert.deepEqual(tv, AWAKE, 'and coming back holds it again')
window.fire('pagehide')
assert.deepEqual(tv, ASLEEP, 'closing lets go')
stop()
hide(false)
assert.deepEqual(tv, ASLEEP)

allowed = false
video.setupTizenLifecycle(() => {})
assert.equal(tv.saver, false, 'a TV that refuses the lock still keeps its screensaver off')
console.log('keep screen ok')
process.exit(0)
