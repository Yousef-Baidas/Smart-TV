import { createEffect, createSignal, on, untrack } from 'solid-js'

// Two stacked pictures take turns, so the one on screen stays until the next has loaded.
export const createCrossfade = (wanted) => {
  const [lower, setLower] = createSignal(untrack(wanted))
  const [upper, setUpper] = createSignal('')
  const [upperOnTop, setUpperOnTop] = createSignal(false)
  const [shown, setShown] = createSignal(true)
  const empty = () => !untrack(lower) && !untrack(upper)
  const reveal = (src, isUpper) => {
    if (src !== wanted()) return
    setUpperOnTop(isUpper)
    setShown(true)
  }
  createEffect(
    on(wanted, (src) => {
      if (!src) return empty() || setShown(false)
      if (empty()) return setLower(src)
      if (untrack(lower) === src) return reveal(src, false)
      if (untrack(upper) === src) return reveal(src, true)
      if (untrack(upperOnTop)) setLower(src)
      else setUpper(src)
    }),
  )
  return { lower, upper, upperOnTop, shown, lowerLoaded: () => reveal(lower(), false), upperLoaded: () => reveal(upper(), true) }
}
