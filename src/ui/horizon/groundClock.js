import { createEffect, createRoot } from 'solid-js'
import { sunTimes, weather } from '../sky/index.jsx'
import { minute } from './clock.js'
import { groundOf } from './grounds.js'
import { setOutside } from './ground.js'

// Follows the hour and the weather for as long as the app runs.
export const startGround = () =>
  createRoot(() => {
    createEffect(() => {
      const w = weather()
      setOutside(groundOf(w && w.kind, minute(), sunTimes()))
    })
  })
