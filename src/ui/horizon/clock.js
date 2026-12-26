import { createSignal } from 'solid-js'
import { shiftedNow } from '../../utils/clock.js'
import * as settings from '../../state/settings.js'

const MINUTE_MS = 60000
const LATE_MS = 50

const [time, setTime] = createSignal(Date.now())
let running = false
const waitForMinute = () =>
  setTimeout(() => {
    setTime(Date.now())
    waitForMinute()
  }, MINUTE_MS + LATE_MS - (Date.now() % MINUTE_MS))

export const nowMs = () => {
  if (!running) {
    running = true
    waitForMinute()
  }
  return time()
}
export const wallTime = () => {
  nowMs()
  return shiftedNow(settings.all().timeOffsetHours).getTime()
}
