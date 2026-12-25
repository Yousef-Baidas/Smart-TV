// A Continue Watching or Next Up tile on Samsung's Smart Hub, or a card on Couch TV's home, raises
// moonfin:deepLink (platform/tizen/smarthub.js), and its title opens the way those cards do on Home. A tile
// left from another server is dropped. Null when there's nothing to open.
const TYPES = { episode: 'Episode', series: 'Series' }
export const deepLinkItem = (link, user) => {
  if (!link || !link.id) return null
  if (link.serverId && user && user.ServerId && link.serverId !== user.ServerId) return null
  return { Id: link.id, Type: TYPES[link.type] || 'Movie' }
}
// A newly added title opens on its page whatever Default Action says, since nobody has started it.
export const deepLinkPlays = (link, action) => action === 'play' && link.open !== 'details' && link.type !== 'series'
