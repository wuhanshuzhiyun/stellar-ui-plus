/**
 * ste-calendar 日历组件 Props 属性定义
 * 包含日历的基础配置、模式控制、文本标签、颜色主题、日期限制与区间选择等参数
 */
import type { PropType } from 'vue';
import type { DateType, SignType } from './date';
import type { Dayjs } from '../../types/index';

export default {
    title: { type: String, default: () => '日期选择' },
    showTitle: { type: Boolean, default: () => true },
    list: { type: Array as PropType<DateType[]>, default: () => [] },
    mode: { type: String, default: () => 'single' },
    startText: { type: String, default: () => '开始' },
    endText: { type: String, default: () => '结束' },
    /** 是否展示范围选择器的起止文案（如“开始”、“结束”），默认为 true。若为 false 则隐藏文案并释放上下预留占位 */
    showRangeText: { type: Boolean, default: () => true },
    /** 主题颜色（选中日期背景、周末文日期颜色和确定按钮） */
    color: { type: String, default: () => '' },
    /** 范围选择器中间区间的背景色（不含起止日期，起止日期仍使用 color 主题色）。无值时自动取主题色 0.2 透明度 */
    rangeColor: { type: String, default: () => '' },
    minDate: { type: [String, Number, Date], default: () => 0 },
    maxDate: { type: [String, Number, Date], default: () => 0 },
    viewStart: { type: [String, Number, Date], default: () => 0 },
    viewEnd: { type: [String, Number, Date], default: () => 0 },
    maxCount: { type: [Number, String], default: () => 0 },
    formatter: { type: String, default: () => 'YYYY-MM-DD' },
    showMark: { type: Boolean, default: () => true },
    readonly: { type: Boolean, default: () => false },
    maxRange: { type: Number, default: () => null },
    rangePrompt: { type: String, default: () => null },
    showRangePrompt: { type: Boolean, default: () => true },
    allowSameDay: { type: Boolean, default: () => false },
    showConfirm: { type: Boolean, default: () => true },
    width: { type: [Number, String], default: () => '100%' },
    height: { type: [Number, String], default: () => '100%' },
    signs: { type: Object as PropType<{ [key: string]: SignType }>, default: () => ({}) },
    /** 默认定位日期，默认取当天，使日历首帧即对齐当前年月 */
    defaultDate: { type: [String, Number, Date], default: () => Date.now() },
    monthCount: { type: Number, default: () => 12 },
    weekendColor: { type: String, default: () => '' },
    showScrollbar: { type: Boolean, default: () => true },
    /**
     * 月份标题展示格式化配置
     * 支持传入 Dayjs 格式化模板字符串（如 'YYYY年MM月'、'YYYY-MM'、'YYYY/MM'）或自定义格式化函数 (date: Dayjs) => string
     * 默认值为 'YYYY年MM月'
     */
    monthFormatter: {
        type: [String, Function] as PropType<string | ((date: Dayjs) => string)>,
        default: () => 'YYYY年MM月',
    },
    /**
     * 是否开启前后无限滚动模式（默认开启）
     * 开启后，在未设置 viewStart / viewEnd 时，自动以 defaultDate 为基准向前和向后扩展年份
     * 内部基于纯数学虚拟滑动窗口，无论滚动跨度多少年均不会造成内存溢出崩溃
     */
    infinite: { type: Boolean, default: () => true },
    /**
     * 无限滚动模式下预设的单向年份跨度（默认 10 年，即向前 10 年、向后 10 年，共 20 年）
     * 配合虚拟列表使用，即使设置为 50 或 100 年也仅生成轻量数值元数据，内存消耗极低
     */
    infiniteYears: { type: Number, default: () => 10 },
    /**
     * 是否启用虚拟滑动窗口（默认 true，任意月份数均只渲染视口及缓冲区）
     * 设为 false 时回退为全量渲染，仅作为个别端出现占位异常时的逃生舱
     */
    virtualize: { type: Boolean, default: () => true },
    /**
     * 虚拟列表可视区域上下预渲染的月份缓冲区数量（默认上下各预热 3 个月）
     * 可有效避免快速惯性滚动时的白屏闪烁
     */
    bufferCount: { type: Number, default: () => 3 },
};

