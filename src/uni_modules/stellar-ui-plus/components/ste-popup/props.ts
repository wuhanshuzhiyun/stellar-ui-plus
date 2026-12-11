import type { PropType } from 'vue'
import type { PositionType, SizeType } from '../../types/index'

export default {
  show: { type: Boolean, default: false },
  backgroundColor: { type: String, default: '#ffffff' },
  showMask: { type: Boolean, default: true },
  isMaskClick: { type: Boolean, default: true },
  width: { type: [String, Number] as PropType<SizeType>, default: '100vw' },
  height: { type: [String, Number] as PropType<SizeType>, default: 'auto' },
  position: { type: String as PropType<PositionType>, default: 'center' },
  round: { type: Boolean, default: false },
  showClose: { type: Boolean, default: true },
  offsetX: { type: [String, Number], default: 0 },
  offsetY: { type: [String, Number], default: 0 },
  duration: { type: Number, default: 200 },
  zIndex: { type: [Number, String], default: 998 },
  keepContent: { type: Boolean, default: true },
  /**
   * 内容渲染时机
   * after：动画结束后渲染（默认，动画最流畅；低端机内容区空白时间 = 动画时长 + 内容首次渲染时长）
   * immediate：动画开始即同步渲染，内容与弹窗一起出现，消除动画期与挂载期的空白；
   *            动画期间渲染可能轻微掉帧，适合日历、表格等轻量虚拟内容
   */
  contentTiming: {
    type: String as PropType<'after' | 'immediate'>,
    default: 'after',
  },
}
