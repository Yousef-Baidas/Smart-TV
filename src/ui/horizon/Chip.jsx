import { Show, createMemo } from 'solid-js'
import { textWidth } from '../text.js'
import { sunTimes, weather } from '../sky/index.jsx'
import HzText from './HzText.jsx'
import { mirrorX } from './mirror.js'
import { minute, wallTime } from './clock.js'
import { clockText } from './words.js'
import { groundColors } from './look.js'

export const weatherIcon = (kind, cut = 'hz') => {
  const { rise, set } = sunTimes()
  const clear = minute() >= rise && minute() < set ? 'sun' : 'moon'
  return `icons/${cut}_${{ clear, overcast: 'cloud' }[kind] || kind}.webp`
}
export const degrees = (w) => `${Math.round(w.tempC)}°`

const evenWidth = (text) => textWidth(text.replace(/\d/g, ''), 28, 'medium') + text.replace(/\D/g, '').length * 0.6 * 28

export const chipBox = () => {
  const weatherNow = weather()
  const time = clockText(wallTime())
  const temp = weatherNow ? degrees(weatherNow) : ''
  const timeX = temp ? 22 + 32 + 10 + evenWidth(temp) + 24 : 22
  const w = Math.round(timeX + evenWidth(time) + 22)
  return { temp, icon: weatherNow ? weatherIcon(weatherNow.kind) : '', time, timeX, w, x: mirrorX(1860 - w, w) }
}

export default function Chip() {
  const box = createMemo(chipBox)
  return (
    <view x={box().x} y={60} width={box().w} height={56} borderRadius={14} color={groundColors().dock}>
      <Show when={box().temp}>
        <view x={mirrorX(22, 32, box().w)} y={12} width={32} height={32} src={box().icon} color={groundColors().ink} />
        <HzText start={64} y={11} within={box().w} size={28} lh={34} font="jost-medium-clock-web" text={box().temp} color={groundColors().ink} />
      </Show>
      <HzText start={box().timeX} y={11} within={box().w} size={28} lh={34} font="jost-medium-clock-web" text={box().time} color={groundColors().ink} />
    </view>
  )
}
