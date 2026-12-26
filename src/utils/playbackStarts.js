// Lets a listener outside the player hear that a title has started, without loading the player's code.
const listeners = []
export const onPlaybackStarted = (fn) => listeners.push(fn)
export const playbackStarted = (readSession) => listeners.forEach((fn) => fn(readSession))
