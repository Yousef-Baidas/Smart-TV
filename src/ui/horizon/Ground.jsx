import { rtl } from './mirror.js'
import { LINE_Y, RISE, hz } from './look.js'

// The land under the horizon and the line itself, which fills to show how much of a title is watched.
export default function Ground(props) {
  return (
    <view>
      <view y={LINE_Y} width={1920} height={1080 - LINE_Y} colorTop={hz().a} colorBottom={hz().b} />
      <view y={LINE_Y - 3} width={1920} height={6} color={hz().line} />
      <view y={LINE_Y - 3} width={1920} height={6} color={hz().glow} pivotX={rtl() ? 1 : 0} scaleX={props.watched || 0} transition={{ scaleX: RISE }} />
    </view>
  )
}
