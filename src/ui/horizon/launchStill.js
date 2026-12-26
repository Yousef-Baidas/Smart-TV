import { createEffect, createMemo, createRoot, on } from 'solid-js'
import { Config, getRenderer } from '@solidtv/solid'
import * as settings from '../../state/settings.js'
import { getStore } from '../../state/store.js'
import { router } from '../../app/router.js'
import { assetUrl } from '../../utils/assetUrl.js'
import { afterDraw } from '../afterDraw.js'
import { whenBackdrop } from '../whenBackdrop.js'
import { afterHomeReady, whenHomeShown } from '../../utils/homeReady.js'
import { isSignInPinEnabled, signInPinFor } from '../../utils/signInPin.js'
import { sunTimes } from '../sky/index.jsx'
import { chipBox } from './Chip.jsx'
import { CARD_W, STEP, hz } from './look.js'
import { mx, rtl } from './mirror.js'
import { STILL_KEY, mayKeepStill, stillHours } from './still.js'

const GATES = ['/login', '/pin', '/setup']
const LONGEST_MS = 4000
const ROW_TOP = 644
const ROW_H = 272
const SEEN = 5
const POSE_GAP_MS = 60
let kept = ''

const drop = () => {
  kept = ''
  localStorage.removeItem(STILL_KEY)
}

// Home's pictures and font atlases from last time, which src/start.js decodes while the app loads, go up before Home asks
// for them. One an update replaced, or an engine that ignores the premultiply option, loads as usual.
export const takeStillPictures = ({ stage: { txManager } }) => {
  if (!window.__moonfinStill) return
  const take = () =>
    window.__moonfinStill.pictures.forEach(({ src, premultiplyAlpha, bitmap }) =>
      bitmap.then((data) => {
        const texture = txManager.createTexture('ImageTexture', { src, premultiplyAlpha })
        if (texture.state !== 'initial' || assetUrl(src) !== src || txManager.imageBitmapSupported.premultiplyHonored === false) return
        texture.textureData = { data, premultiplyAlpha: false }
        texture.setRenderableOwner('launch', true)
        afterHomeReady().then(() => texture.setRenderableOwner('launch', false))
      }, () => {}),
    )
  if (txManager.initialized) take()
  else txManager.once('initialized', take)
}
const picturesOf = ({ stage }) => {
  const out = []
  stage.txManager.keyCache.forEach((t) => {
    const n = t.shownBy
    // A font's atlas is held by its text rather than shown by a node.
    if (t.props.src && (n ? n.renderState === 8 && n.worldAlpha > 0 : t.renderableOwners.size)) out.push(encodeURIComponent(t.props.src) + (t.props.premultiplyAlpha ? '' : '!'))
  })
  return out.join()
}

export const startLaunchStill = () => {
  const still = window.__moonfinStill
  createRoot(() => {
    createEffect(on(() => getStore().userId, (id, was) => was && drop()))
    createEffect(on(createMemo(() => JSON.stringify(settings.all())), drop, { defer: true }))
    createEffect(() => {
      if (GATES.indexOf(router.state.path) < 0) return
      drop()
      if (still) still.end()
    })
  })
  if (!still) return
  setTimeout(() => still.hand(still.end), LONGEST_MS)
  whenHomeShown().then(() => afterDraw(getRenderer(), () => still.hand(() => whenBackdrop(getRenderer(), 0).then(still.end))))
}

const canvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
const jpeg = (c) =>
  new Promise((resolve) =>
    c.canvas.toBlob(
      (blob) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.readAsDataURL(blob)
      },
      'image/jpeg',
      0.9,
    ),
  )

// Keeps Home as it stands for src/start.js, with its first row once with no card lit and once with each.
// [pose] lights the card it's given, and [stays] says whether Home still stands as it did. Nothing of this
// shows, since the screen only gets a task's last frame, and a key waits for one pose at the most.
export const keepStill = async (of, count, pose, stays) => {
  if (of === kept) return
  const hasPin = isSignInPinEnabled(signInPinFor(settings.all(), getStore().userId))
  if (!mayKeepStill(settings.all(), getStore(), hasPin)) return
  kept = of
  const { stage } = getRenderer()
  const drawn = document.querySelector('#app canvas')
  const seen = Math.min(SEEN, count)
  const first = mx(60, CARD_W) - (STEP - CARD_W) / 2
  const step = rtl() ? -STEP : STEP
  const whole = canvas(1920, 1080)
  const row = canvas(1920, ROW_H)
  const lit = canvas(seen * STEP, ROW_H)
  const draw = (card) => {
    pose(card)
    stage.drawFrame()
  }
  const take = (card, copy) =>
    new Promise((resolve) => setTimeout(resolve, POSE_GAP_MS)).then(() => {
      if (kept !== of || !stays()) return false
      Config.animationsEnabled = false
      draw(card)
      copy()
      if (card !== null) draw(null)
      Config.animationsEnabled = true
      return true
    })

  const poses = [
    [null, () => whole.drawImage(drawn, 0, 0)],
    [-1, () => row.drawImage(drawn, 0, -ROW_TOP)],
  ]
  for (let i = 0; i < seen; i++) poses.push([i, () => lit.drawImage(drawn, first + i * step, ROW_TOP, STEP, ROW_H, i * STEP, 0, STEP, ROW_H)])
  for (const [card, copy] of poses) {
    if (await take(card, copy)) continue
    if (kept === of) kept = ''
    return
  }
  const chip = chipBox()
  whole.fillStyle = hz().dock
  whole.fillRect(chip.x + 14, 60, chip.w - 28, 56)

  const pictures = await Promise.all([whole, row, lit].map(jpeg))
  if (kept !== of) return
  const place = [first, step, ROW_TOP, STEP, ROW_H, seen, count].join()
  localStorage.setItem(STILL_KEY, [stillHours(Date.now(), sunTimes()), pictures[0], place, pictures[1], pictures[2], picturesOf(getRenderer())].join(' '))
}
