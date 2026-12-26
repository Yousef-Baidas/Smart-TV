import { createEffect, createSignal, on, onCleanup } from 'solid-js'
import { isHorizon } from '../theme.js'

// What Horizon's parts tell each other: whether the dock has focus, and which edge the page on top wants
// it on: the foot, where that page leaves room for it, or the top.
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

// The title Home rests on, or null.
export const [restingOn, setRestingOn] = createSignal(null)
