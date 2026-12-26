import { createEffect, createSignal, on, onCleanup } from 'solid-js'
import { isHorizon } from '../theme.js'

export const [dockFocus, setDockFocus] = createSignal(false)
const [footPages, setFootPages] = createSignal([])
export const dockAtFoot = () => footPages().length > 0

const DOCKED = /^\/(library|genres?|favorites|settings)(\/|$)/
export const standsOnDock = (path) => isHorizon() && DOCKED.test(path)

export const keepDockAtFoot = (active) => {
  const me = {}
  const leave = () => setFootPages((list) => list.filter((x) => x !== me))
  createEffect(on(active, (now) => (now ? setFootPages((list) => list.concat([me])) : leave())))
  onCleanup(leave)
}

export const [restingOn, setRestingOn] = createSignal(null)

// The titles Home's first row shows, or null while that isn't known.
export const [firstRow, setFirstRow] = createSignal(null)
