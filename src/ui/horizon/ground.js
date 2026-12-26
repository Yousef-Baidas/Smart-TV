import { createSignal } from 'solid-js'

const [outside, setOutside] = createSignal('night')
const [overVideo, setOverVideo] = createSignal(false)

export { setOutside, setOverVideo }
export const ground = () => (overVideo() ? 'night' : outside())
