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
