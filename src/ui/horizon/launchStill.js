import { createEffect, createMemo, createRoot, on } from 'solid-js'
import { getRenderer } from '@solidtv/solid'
import * as settings from '../../state/settings.js'
import { getStore } from '../../state/store.js'
import { router } from '../../app/router.js'
import { afterDraw } from '../afterDraw.js'
import { whenBackdrop } from '../whenBackdrop.js'
import { whenHomeShown } from '../../utils/homeReady.js'
import { isSignInPinEnabled, signInPinFor } from '../../utils/signInPin.js'
import { sunTimes } from '../sky/index.jsx'
import { chipBox } from './Chip.jsx'
import { hz } from './look.js'
import { STILL_KEY, mayKeepStill, stillHours } from './still.js'

const GATES = ['/login', '/pin', '/setup']
const LONGEST_MS = 4000
let kept = ''

const drop = () => {
  kept = ''
  localStorage.removeItem(STILL_KEY)
}
const takeDown = () => {
  const img = document.getElementById('still')
  if (img) img.parentNode.removeChild(img)
}

export const startLaunchStill = () => {
  createRoot(() => {
    createEffect(on(() => getStore().userId, (id, was) => was && drop()))
    createEffect(on(createMemo(() => JSON.stringify(settings.all())), drop, { defer: true }))
    createEffect(() => {
      if (GATES.indexOf(router.state.path) < 0) return
      drop()
      takeDown()
    })
  })
  setTimeout(takeDown, LONGEST_MS)
  whenHomeShown()
    .then(() => whenBackdrop(getRenderer(), 0))
    .then(takeDown)
}

// Copies the canvas as Home rests on its first title. `of` names what Home shows, so the same picture is
// taken once. The time and the weather would be old by the next launch, so their corner stays empty.
export const keepStill = (of) => {
  if (of === kept) return
  const hasPin = isSignInPinEnabled(signInPinFor(settings.all(), getStore().userId))
  if (!mayKeepStill(settings.all(), getStore(), hasPin)) return
  const renderer = getRenderer()
  kept = of
  const tick = () => {
    renderer.off('frameTick', tick)
    // The canvas holds its picture until the frame's task ends.
    Promise.resolve().then(() => {
      const copy = document.createElement('canvas')
      copy.width = 1920
      copy.height = 1080
      const c = copy.getContext('2d')
      c.drawImage(document.querySelector('#app canvas'), 0, 0, 1920, 1080)
      const chip = chipBox()
      c.fillStyle = hz().dock
      c.fillRect(chip.x + 14, 60, chip.w - 28, 56)
      copy.toBlob(
        (blob) => {
          const reader = new FileReader()
          reader.onload = () => kept === of && localStorage.setItem(STILL_KEY, stillHours(Date.now(), sunTimes()) + ',' + reader.result)
          reader.readAsDataURL(blob)
        },
        'image/jpeg',
        0.9,
      )
    })
  }
  renderer.stage.requestRender()
  renderer.on('frameTick', tick)
}
