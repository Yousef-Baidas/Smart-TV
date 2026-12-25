import { getServerUrl } from '../../services/jellyfinApi.js'
import * as settings from '../../state/settings.js'
import { modernCardImageUrl } from '../components/home/cardArtwork.js'
import { CARD_W } from './look.js'

// Every row draws one wide card, so the server and TMDB are asked for art at that width.
export const cardImage = (item) => {
  if (!item) return ''
  const url = modernCardImageUrl(item, true, { itemServerUrl: item._serverUrl || getServerUrl(), isStaticMyMedia: false, useSeriesThumbnails: settings.get('useSeriesThumbnails') })
  return url ? url.replace(/maxWidth=\d+/, 'maxWidth=' + CARD_W).replace(/\/t\/p\/(w\d+|original)\//, '/t/p/w300/') : ''
}
