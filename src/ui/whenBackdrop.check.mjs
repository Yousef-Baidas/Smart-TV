// Checks whenBackdrop: it waits while a backdrop on screen loads, and ignores one off screen or under
// a hidden parent, and smaller pictures.
//   node src/ui/whenBackdrop.check.mjs
import assert from 'node:assert/strict'
import { whenBackdrop } from './whenBackdrop.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const node = (renderState, worldAlpha = 1, w = 1920, h = 1080) => ({ renderState, worldAlpha, props: { w, h } })
const tex = (state, shownBy = null) => ({ state, shownBy, renderableOwners: { size: 0 } })
const setup = (textures, area) => {
  const listeners = []
  const keyCache = new Map(textures.map((t, i) => [i, t]))
  const r = { on: (e, f) => listeners.push(f), off: (e, f) => listeners.indexOf(f) >= 0 && listeners.splice(listeners.indexOf(f), 1), stage: { txManager: { keyCache } } }
  let done = false
  whenBackdrop(r, area).then(() => (done = true))
  return async (n) => {
    for (let i = 0; i < n; i++) {
      listeners.slice().forEach((f) => f())
      await sleep(2)
    }
    return done
  }
}

const art = tex('loading', node(8))
const atlas = { ...tex('loading'), renderableOwners: { size: 1 } }
const frames = setup([art, tex('initial', node(4)), tex('loading', node(8, 0)), tex('loaded', node(8)), tex('loading', node(8, 1, 36, 36)), tex('loading'), atlas])
assert.equal(await frames(4), false, 'waits on the backdrop on screen')
art.state = 'loaded'
assert.equal(await frames(1), false, "one calm frame isn't enough")
assert.equal(await frames(1), true)

// The kept picture of Home asks for everything on screen, and the words draw from atlases no node shows.
const all = setup([tex('loaded', node(8)), tex('loading'), atlas], 0)
assert.equal(await all(4), false, 'waits on a font')
atlas.state = 'loaded'
assert.equal(await all(2), true)
console.log('whenBackdrop ok')
