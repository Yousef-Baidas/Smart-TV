import { createEffect, createSignal, on, onCleanup } from 'solid-js'

// What Horizon's parts tell each other: whether the dock has focus, and which edge the page on top wants
// it on. Home and a title's page keep it at the foot. Every other page has its content there, so it
// goes to the top, where those pages leave room for a bar.
export const [dockFocus, setDockFocus] = createSignal(false)
const [footPages, setFootPages] = createSignal([])
export const dockAtFoot = () => footPages().length > 0

export const keepDockAtFoot = (active) => {
  const me = {}
  const leave = () => setFootPages((list) => list.filter((x) => x !== me))
  createEffect(on(active, (now) => (now ? setFootPages((list) => list.concat([me])) : leave())))
  onCleanup(leave)
}
