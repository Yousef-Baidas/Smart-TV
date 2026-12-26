import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { stubUnloadable } from '../../../scripts/stubUnloadable.mjs'

stubUnloadable()
registerHooks({
  resolve: (spec, ctx, next) => next(spec.startsWith('@moonfin/app/src/') ? new URL('../../' + spec.slice(17) + '.js', import.meta.url).href : spec, ctx),
})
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
window.tizen = {}
let saverOn = true
globalThis.webapis = { appcommon: { AppCommonScreenSaverState: { SCREEN_SAVER_ON: 1, SCREEN_SAVER_OFF: 0 }, setScreenSaver: (state) => (saverOn = state === 1) } }
let tick = null
globalThis.setInterval = (fn) => ((tick = fn), 1)
globalThis.clearInterval = () => (tick = null)
const video = await import('./video.js')
const hide = (hidden) => {
  document.hidden = hidden
  document.fire('visibilitychange')
}

const stop = video.setupTizenLifecycle(() => {})
assert.equal(saverOn, false, 'from the moment the app starts')
await video.keepScreenOn(true)
await video.keepScreenOn(false)
assert.equal(saverOn, false, 'a paused film or a closed trailer lets nothing go')
saverOn = true
tick()
assert.equal(saverOn, false, 'the screensaver is kept off while nobody presses a key')
hide(true)
assert.deepEqual([saverOn, tick], [true, null], 'another app in front gets the TV back as it was')
hide(false)
assert.equal(saverOn, false, 'and coming back holds it again')
window.fire('pagehide')
assert.equal(saverOn, true, 'closing lets go')
stop()
hide(false)
assert.equal(saverOn, true)
console.log('keep screen ok')
process.exit(0)
