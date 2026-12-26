import { createEffect, createRoot } from 'solid-js'
import { sunTimes, weather } from '../sky/index.jsx'
import { nowMs } from './clock.js'
import { groundOf } from './grounds.js'
import { setOutside } from './ground.js'

export const startGround = () =>
  createRoot(() => {
    createEffect(() => {
      const w = weather()
      setOutside(groundOf(w && w.kind, nowMs(), sunTimes()))
    })
  })
