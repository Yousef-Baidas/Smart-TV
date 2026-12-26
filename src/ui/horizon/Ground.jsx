import { rtl } from './mirror.js'
import { LINE_Y, RISE, groundColors } from './look.js'

export default function Ground(props) {
  return (
    <view>
      <view y={LINE_Y} width={1920} height={1080 - LINE_Y} colorTop={groundColors().top} colorBottom={groundColors().foot} />
      <view y={LINE_Y - 3} width={1920} height={6} color={groundColors().line} />
      <view y={LINE_Y - 3} width={1920} height={6} color={groundColors().glow} pivotX={rtl() ? 1 : 0} scaleX={props.watched || 0} transition={{ scaleX: RISE }} />
    </view>
  )
}
