import { createSignal } from 'solid-js'
import { shiftedNow } from '../../utils/clock.js'
import * as settings from '../../state/settings.js'

const [now, setNow] = createSignal(Date.now())
let running = false
const tick = () => {
  setNow(Date.now())
  setTimeout(tick, 60050 - (Date.now() % 60000))
}

export const minute = () => {
  if (!running) {
    running = true
    setTimeout(tick, 60050 - (Date.now() % 60000))
  }
  return now()
}
export const wallTime = () => (minute(), shiftedNow(settings.all().timeOffsetHours).getTime())
