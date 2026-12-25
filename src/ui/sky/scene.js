// The sky as renderer nodes, driven outside Solid like the seasonal particles. One weather is one box
// of layers. A minute repaints only the layers whose light changed, and another weather builds a new
// box that fades in over the old one, whose textures then go.
import { STRIPS, cloudLook, colorsOf, landLook, mistLook, moonSpot, ramp, starry, sunSpot, toneOf } from './light.js'
import { LAND_Y, loadPictures, paintClouds, paintLand, paintSky, releasePictures, skyPictures } from './paint.js'
import { FALLING, FALLS, FLASH_Y, MISTS, OPEN_H, W, drift, fall, flash, holdStill, mist, moveAll, stepOf, twinkle } from './motion.js'

const FADE_MS = 1200
const KEEP = { preventCleanup: true }
const GROUND = [0x121d2dff, 0x0a111cff]

const hex = (c, a = 1) => ((Math.round(c[0]) << 24) | (Math.round(c[1]) << 16) | (Math.round(c[2]) << 8) | Math.round(a * 255)) >>> 0
// A look as a key, to the precision anyone could see.
const keyOf = (look) => JSON.stringify(look, (k, v) => (typeof v === 'number' ? (Math.abs(v) > 2 ? Math.round(v) : Math.round(v * 100) / 100) : v))

export const createScene = (stage, parent, { still, onTone }) => {
  const tx = stage.txManager
  const root = stage.createNode({ parent, x: 0, y: 0, w: W, h: OPEN_H, pivot: 0, clipping: true, color: 0 })
  // The sky's plain colors, there from the first frame until the first pictures are up.
  const plain = stage.createNode({ parent: root, w: W, h: OPEN_H, color: 0xffffffff })
  const ground = stage.createNode({ parent, x: 0, w: W, h: 0, pivot: 0, colorTop: GROUND[0], colorBottom: GROUND[1] })
  let view = null
  let coming = null
  let leaving = null
  let running = false
  let dead = false
  let faded = 1
  let clock = 0
  let last = 0
  let raf = 0
  let timer = 0

  const upload = (picture) =>
    new Promise((resolve) => {
      if (!picture) return resolve(null)
      const t = tx.createTexture('ImageTexture', { src: () => picture })
      t.preventCleanup = true
      t.once('loaded', () => resolve(t))
      t.once('failed', () => resolve(null))
      tx.loadTexture(t)
    })
  const free = (t) => t && stage.txMemManager.destroyTexture(t)

  const layer = (v, id, props) => {
    const node = stage.createNode({ x: 0, y: 0, color: 0xffffffff, ...props, parent: v.box, textureOptions: KEEP })
    v.layers[id] = { nodes: [node], texture: null, key: '' }
    return node
  }
  // One picture twice side by side, which slides one width and starts over. Strips of one id share it.
  const strip = (v, id, y, h) => {
    const node = stage.createNode({ parent: v.box, y, w: 2 * W, h, color: 0 })
    const half = (x) => stage.createNode({ parent: node, x, w: W, h, color: 0xffffffff, textureOptions: KEEP })
    if (!v.layers[id]) v.layers[id] = { nodes: [], texture: null, key: '' }
    v.layers[id].nodes.push(half(0), half(W))
    return node
  }
  const build = (s, key) => {
    const v = { key, kind: s.kind, box: stage.createNode({ parent: root, w: W, h: OPEN_H, alpha: 0, color: 0 }), layers: {}, movers: [], turn: 0, gone: false }
    layer(v, 'sky', { w: W, h: 320 })
    if (starry(s.kind, s.alt)) {
      const held = stage.createNode({ parent: v.box, w: W, h: 200, color: 0 })
      v.stars = held
      layer(v, 'twinkle', { w: W, h: 200 }).parent = held
      v.movers.push(twinkle(v.layers.twinkle.nodes[0]))
    }
    if (STRIPS[s.kind]) v.movers.push(drift(strip(v, 'clouds', 0, 290), s.kind))
    if (s.kind === 'storm') v.movers.push(flash(layer(v, 'flash', { y: FLASH_Y, w: 1000, h: 290, alpha: 0 })))
    const mists = MISTS[s.kind] || []
    const bank = (i) => v.movers.push(mist(strip(v, 'mist', mists[i].y, mists[i].h), mists[i], s.kind))
    // Bright dust blows far off, behind the hills. Nearer dust is in shade, so white text reads over it.
    if (s.kind === 'dust') bank(0)
    layer(v, 'land', { y: LAND_Y, w: W, h: 334 })
    if (s.kind === 'fog') bank(0)
    if (mists[1]) bank(1)
    ;(FALLING[s.kind] || []).forEach((name) => {
      const f = FALLS[name]
      v.movers.push(fall(layer(v, name, { w: W + f.slant + 2 * f.sway, h: OPEN_H + f.period }), name))
    })
    if (still) holdStill(v.movers)
    else moveAll(v.movers, clock)
    return v
  }

  const drop = (v) => {
    if (!v || v.gone) return
    v.gone = true
    v.box.destroy()
    Object.keys(v.layers).forEach((id) => free(v.layers[id].texture))
  }

  // What each layer would show now: its look, the pictures it needs and how to paint it.
  const jobsOf = (v, s) => {
    const c = colorsOf(s)
    const jobs = []
    const job = (id, look, names, draw) => {
      const key = keyOf(look)
      if (v.layers[id].key !== key) jobs.push({ id, key, names, draw })
    }
    const sun = sunSpot(s)
    const moon = moonSpot(s.moon)
    job('sky', [c.slice(0, 5), sun.x, sun.y, moon.x, moon.y, s.moon.lit, ramp(-6, -13, s.alt)], skyPictures(s), (got) => paintSky(s, c, got))
    const asIs = (id, name) => job(id, 1, [name], (got) => got[name])
    if (v.layers.twinkle) asIs('twinkle', 'twinkle')
    if (v.layers.clouds) {
      const look = cloudLook(s, c)
      const [body, tops, unders] = ['a', 'h', 'l'].map((part) => `${STRIPS[s.kind]}-${part}`)
      job('clouds', look.slice(0, 4), [body, tops, unders], (got) => paintClouds(got[body], got[tops], got[unders], look))
    }
    if (v.layers.flash) asIs('flash', 'flash')
    const land = landLook(s, c)
    job('land', land, [land.a, land.b], (got) => paintLand(got[land.a], got[land.b], land))
    if (v.layers.mist) asIs('mist', 'mist-a')
    ;(FALLING[s.kind] || []).forEach((name) => asIs(name, name))
    return jobs
  }

  // The mist and the clouds' strength follow the light without a new picture.
  const tint = (v, s) => {
    mistLook(s).forEach(([color, a], i) => v.layers.mist.nodes.slice(2 * i, 2 * i + 2).forEach((n) => (n.color = hex(color, a))))
    if (v.layers.clouds) v.layers.clouds.nodes.forEach((n) => (n.alpha = cloudLook(s, colorsOf(s))[4]))
  }

  const breath = () => new Promise((resolve) => setTimeout(resolve, 0))
  const paint = async (v, s) => {
    const turn = ++v.turn
    const old = () => dead || v.gone || v.turn !== turn
    const jobs = jobsOf(v, s)
    const names = []
    jobs.forEach((j) => j.names.forEach((n) => names.indexOf(n) < 0 && names.push(n)))
    const got = await loadPictures(names)
    for (const j of jobs) {
      // One picture at a time, so a key press gets its turn between two.
      await breath()
      if (old()) break
      const texture = await upload(j.names.every((n) => got[n]) ? j.draw(got) : null)
      if (old()) {
        free(texture)
        break
      }
      const l = v.layers[j.id]
      const before = l.texture
      // A picture that wouldn't load is asked for again next minute.
      if (!texture && before) continue
      l.texture = texture
      l.nodes.forEach((n) => (n.texture = texture))
      l.key = texture ? j.key : ''
      free(before)
    }
    releasePictures(got)
    if (old()) return false
    if (v.stars) v.stars.alpha = ramp(-8, -13, s.alt)
    tint(v, s)
    return true
  }

  const endFade = () => {
    faded = 1
    if (view) view.box.alpha = 1
    drop(leaving)
    leaving = null
  }
  const reveal = (v) => {
    endFade()
    leaving = view
    view = v
    coming = null
    plain.alpha = 0
    if (!leaving || still || !running) endFade()
    else faded = 0
    wake()
  }

  const step = (now) => {
    raf = 0
    const every = stepOf(view.kind)
    const passed = now - last
    // An animation frame comes a little early as often as late.
    if (faded < 1 || passed >= every - 6) {
      last = now
      clock += passed > 250 ? every : passed
      moveAll(view.movers, clock)
      if (leaving) moveAll(leaving.movers, clock)
      if (faded < 1) {
        faded = Math.min(1, faded + Math.min(passed, 50) / FADE_MS)
        view.box.alpha = faded * (2 - faded)
        if (faded === 1) endFade()
      }
    }
    plan()
  }
  const slow = () => step(performance.now())
  const plan = () => {
    const every = stepOf(view.kind)
    if (faded < 1 || every < 50) raf = requestAnimationFrame(step)
    else timer = setTimeout(slow, every)
  }
  const sleep = () => {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    clearTimeout(timer)
  }
  const wake = () => {
    sleep()
    if (!running || !view || still) return
    last = performance.now()
    plan()
  }

  return {
    show(s) {
      const tone = toneOf(s.kind, s.alt)
      const key = [s.kind, tone, starry(s.kind, s.alt), s.rtl].join()
      if (!view) {
        const c = colorsOf(s)
        plain.colorTop = hex(c[0])
        plain.colorBottom = hex(c[2])
      }
      let v = coming || view
      if (!v || v.key !== key) {
        drop(coming)
        v = coming = view && view.key === key ? null : build(s, key)
        if (!v) v = view
      }
      return paint(v, s).then((ready) => {
        if (!ready || (v !== coming && v !== view)) return
        if (v === coming) reveal(v)
        onTone(tone)
      })
    },
    run(on) {
      running = on
      if (!on) endFade()
      wake()
    },
    size(w, h) {
      const scale = w / W
      root.scale = scale
      root.h = Math.min(OPEN_H, h / scale)
      ground.scale = scale
      ground.y = OPEN_H * scale
      ground.h = Math.max(0, h / scale - OPEN_H)
    },
    destroy() {
      dead = true
      running = false
      sleep()
      drop(coming)
      drop(leaving)
      drop(view)
      root.destroy()
      ground.destroy()
    },
  }
}
