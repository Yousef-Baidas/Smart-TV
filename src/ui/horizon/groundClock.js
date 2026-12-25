import { createEffect, createRoot, createSignal } from 'solid-js'
import { sunTimes, weather } from '../sky/index.jsx'
import { groundOf } from './grounds.js'
import { setOutside } from './ground.js'

const MIN = 60000

// Follows the hour and the weather for as long as the app runs.
export const startGround = () =>
  createRoot(() => {
    const [now, setNow] = createSignal(Date.now())
    setInterval(() => setNow(Date.now()), MIN)
    createEffect(() => {
      const w = weather()
      setOutside(groundOf(w && w.kind, now(), sunTimes()))
    })
  })
