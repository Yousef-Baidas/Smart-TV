import { Show, createMemo } from 'solid-js'
import { textWidth } from '../text.js'
import { sunTimes, weather } from '../sky/index.jsx'
import HzText from './HzText.jsx'
import { mx } from './mirror.js'
import { minute, wallTime } from './clock.js'
import { clockText } from './words.js'
import { hz } from './look.js'

export const weatherIcon = (kind) => {
  if (kind !== 'clear') return `icons/hz_${kind === 'overcast' ? 'cloud' : kind}.webp`
  const { rise, set } = sunTimes()
  return minute() >= rise && minute() < set ? 'icons/hz_sun.webp' : 'icons/hz_moon.webp'
}
export const degrees = (w) => `${Math.round(w.tempC)}°`

// The weather and the time, in the corner of a title's sky.
export default function Chip() {
  const time = createMemo(() => clockText(wallTime()))
  const box = createMemo(() => {
    const w = weather()
    const temp = w ? degrees(w) : ''
    const timeX = temp ? 22 + 32 + 12 + textWidth(temp, 28, 'medium') + 24 : 22
    return { temp, icon: w ? weatherIcon(w.kind) : '', timeX, w: Math.round(timeX + textWidth(time(), 28, 'medium') + 22) }
  })
  return (
    <view x={mx(1860 - box().w, box().w)} y={60} width={box().w} height={56} borderRadius={14} color={hz().dock}>
      <Show when={box().temp}>
        <view x={mx(22, 32, box().w)} y={12} width={32} height={32} src={box().icon} color={hz().ink} />
        <HzText x={66} y={11} room={box().w} size={28} lh={34} text={box().temp} color={hz().ink} />
      </Show>
      <HzText x={box().timeX} y={11} room={box().w} size={28} lh={34} text={time()} color={hz().ink} />
    </view>
  )
}
