import { createSignal } from 'solid-js'

// The ground in use (grounds.js). groundClock.js keeps it, and the player holds it at night, since its
// controls lie over a picture whatever the hour.
const [outside, setOutside] = createSignal('night')
const [overVideo, setOverVideo] = createSignal(false)

export { setOutside, setOverVideo }
export const ground = () => (overVideo() ? 'night' : outside())
