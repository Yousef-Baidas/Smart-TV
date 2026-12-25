// The Valley sky: one photographed valley whose light, air and weather follow Amman's.
//
//   <ValleySky width height active />  draws it at 0,0. The picture is 1920 x 560, scaled to `width`,
//     with plain dark ground under it when `height` goes further. `active` false stops every motion and
//     timer and keeps the last picture.
//   skyTone()   'light' or 'dark': the text that reads over the sky now.
//   weather()   null, or { tempC, kind, place: 'Amman', at }, `at` being when it was read, in ms.
//   sunTimes()  { rise, set } of today in Amman, in ms.
import { createEffect, createSignal, onCleanup } from 'solid-js'
import { perfTier } from '../tier.js'
import { createScene } from './scene.js'
import { hold, setTone, sky } from './weather.js'

export { skyTone, sunTimes, weather } from './weather.js'

const reducedMotion = () => !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function ValleySky(props) {
  let root
  let wait = null
  const [scene, setScene] = createSignal(null)
  const active = () => props.active !== false

  const start = () => {
    if (!root.rendered) {
      wait = setTimeout(start, 16)
      return
    }
    setScene(createScene(root.lng.stage, root.lng, { still: perfTier() !== 'high' || reducedMotion(), onTone: setTone }))
  }
  createEffect(() => {
    // Built on the first turn it's active, so a sky nobody has seen costs nothing.
    if (active() && !scene() && !wait) start()
  })
  createEffect(() => active() && onCleanup(hold()))
  createEffect(() => scene() && scene().size(props.width, props.height))
  createEffect(() => {
    if (scene() && active()) scene().show(sky())
  })
  createEffect(() => scene() && scene().run(active()))
  onCleanup(() => {
    clearTimeout(wait)
    if (scene()) scene().destroy()
  })

  return <view ref={root} width={props.width} height={props.height} clipping />
}
