import { durationText, endsText, episodeText, leftText, seasonsText, word } from './words.js'

const TICKS = 600000000

export const isEpisode = (it) => !!it && it.Type === 'Episode'
export const titleOf = (it) => (it ? (isEpisode(it) || it.Type === 'Season' ? it.SeriesName : '') || it.Name || '' : '')
// How much of a title is watched, 0 to 1.
export const watchedOf = (it) => {
  const data = (it && it.UserData) || {}
  return data.PlayedPercentage > 0 ? Math.min(1, data.PlayedPercentage / 100) : 0
}

const minutesOf = (it) => (it.RunTimeTicks > 0 ? Math.round(it.RunTimeTicks / TICKS) : 0)

// The facts line under a title, in the order a viewer asks: which one, how long, how much is left.
export const factsOf = (it, now) => {
  if (!it) return []
  const out = []
  const total = minutesOf(it)
  const done = it.UserData && it.UserData.PlaybackPositionTicks > 0 ? Math.round(it.UserData.PlaybackPositionTicks / TICKS) : Math.round(total * watchedOf(it))
  const left = done > 0 ? Math.max(0, total - done) : 0
  const series = it.Type === 'Series'
  if (isEpisode(it)) out.push(episodeText(it.ParentIndexNumber, it.IndexNumber))
  else if (it.ProductionYear) out.push(String(it.ProductionYear))
  if (series && it.ChildCount > 0) out.push(seasonsText(it.ChildCount))
  if (!series && !isEpisode(it) && total) out.push(durationText(total))
  if (left) out.push(leftText(left))
  if (left && !isEpisode(it)) out.push(endsText(now + left * 60000))
  else if (it.Genres && it.Genres.length) out.push(it.Genres.slice(0, 2).join(', '))
  const said = out.filter(Boolean)
  return said.length ? said : series ? [word('Series')] : []
}
