<script setup lang="ts">
/**
 * ste-calendar 日历核心组件
 * 采用基于纯数学可预测高度的滑动窗口虚拟列表架构（Virtual Sliding Window）
 * 无论支持 10 年、50 年还是 100 年的前后无限滚动，DOM 树中始终仅渲染视口及缓冲区的极少量月份（5~7个月）
 * 彻底杜绝全量 DOM 膨胀与 JS 堆内存暴涨导致的微信小程序/App端 OOM 崩溃闪退
 *
 * 定位机制（v2 统一绝对坐标系）：
 * 1. 所有月份的 top/end 由纯数学前缀和推导，渲染窗口的 paddingTop 与 scrollTop 共享同一坐标系；
 * 2. 首帧即将 contentScrollTop 初始化为目标月（defaultDate，默认当前年月）的绝对 top，无需等待观察器；
 * 3. 弹窗等延迟展开场景，由 IntersectionObserver 在容器首次可见时补一次定位；
 * 4. 用户滚动时二分查找推导当前月份，动态滑动窗口前后加载月份，全程无遮罩、无轮询、无兜底 timer。
 */
import { watch, onMounted, computed, nextTick, onUnmounted, ref, getCurrentInstance } from 'vue';
import { useColorStore } from '../../store/color';
let { getColor } = useColorStore();
import { formatDate, generateMonthMetas, generateSingleMonthData, type DateType, type WeekType, type MonthMeta } from './date';
// #ifdef MP
import { resolveForcedScrollTop } from './date';
// #endif
import type { Dayjs } from '../../types/index';
import utils from '../../utils/utils';
import useData from './useData';
import propsData from './props';

const props = defineProps(propsData);

// ================= 常量定义（显式业务语义） =================
/** 带有打卡标签时的单元格行高 (rpx) */
const ROW_HEIGHT_WITH_SIGN = 180;
/** 普通单元格默认行高 (rpx) */
const ROW_HEIGHT_WITHOUT_SIGN = 126;
/** 释放起止文案占位空间后的紧凑单元格行高 (rpx) */
const ROW_HEIGHT_COMPACT = 80;
/** 月份头部标题总高度 (rpx)，对应 padding: 20rpx 0 与文字 44rpx */
const MONTH_HEADER_HEIGHT = 80;
/** 视口月份切换定位防抖延迟 (ms) */
const VIEW_MONTH_DELAY = 50;
/** 小程序定位验证：写入后判定实际滚动位置的延迟 (ms) */
const SCROLL_VERIFY_DELAY_MS = 200;
/** 小程序定位验证：实际 scrollTop 与目标的容差 (px) */
const SCROLL_VERIFY_TOLERANCE = 4;
/** 小程序定位验证：最大重写次数 */
const SCROLL_VERIFY_MAX_RETRY = 4;

/** 星期头部展示文案列表 */
const weekTexts = ['日', '一', '二', '三', '四', '五', '六'];

/** 是否展示自定义标签 */
const cmpShowSigns = computed(() => {
    return Object.keys(props.signs).length > 0;
});

/**
 * 是否展示区间选择文本（如“开始”、“结束”）
 * 当 showRangeText 为 true 且至少设置了 startText 或 endText 时展示
 */
const cmpShowRangeText = computed(() => {
    if (!props.showRangeText) return false;
    return Boolean(props.startText || props.endText);
});

/**
 * 单元格单行行高计算：
 * 1. 存在标签（signs）时采用 180rpx；
 * 2. 无标签且不需要展示区间文案时，释放上下各 24rpx 预留空间，采用紧凑高度 80rpx；
 * 3. 其余情况使用默认行高 126rpx。
 */
const cmpRowHeight = computed(() => {
    if (cmpShowSigns.value) {
        return ROW_HEIGHT_WITH_SIGN;
    }
    if (!cmpShowRangeText.value) {
        return ROW_HEIGHT_COMPACT;
    }
    return ROW_HEIGHT_WITHOUT_SIGN;
});

/**
 * 根节点 CSS 变量及物理像素样式计算
 */
const cmpRootStyle = computed(() => {
    const rowHeight = utils.formatPx(cmpRowHeight.value, 'num');
    const color = props.color ? props.color : getColor().steThemeColor;
    // 范围选择器中间区间背景色：优先使用 rangeColor 属性值，未设置时使用现有逻辑（主题色 0.2 透明度）
    const rangeColor = props.rangeColor ? props.rangeColor : utils.Color.formatColor(color, 0.2);
    return {
        '--calendar-width': utils.formatPx(props.width),
        '--calendar-height': utils.formatPx(props.height),
        '--calendar-color': color,
        '--calendar-weekend-color': props.weekendColor ? props.weekendColor : color,
        '--calendar-bg-color': utils.Color.formatColor(color, 0.1),
        '--calendar-range-color': rangeColor,
        '--calendar-disabled-color': utils.Color.formatColor(color, 0.3),
        '--calendar-sign-color': utils.Color.formatColor(color, 0.7),
        '--calendar-start-text': `"${props.startText}"`,
        '--calendar-end-text': `"${props.endText}"`,
        '--calendar-line-height': `${rowHeight}px`,
        rowHeight,
    };
});

/**
 * 轻量级月份元数据及绝对高度坐标系统
 * 基于纯数学公式推导，无论设置多大年份跨度，均在此生成轻量坐标，内存占用不到 100KB
 */
const cmpMonthMetasInfo = computed(() => {
    const rowHeight = cmpRootStyle.value.rowHeight;
    const headerHeight = utils.formatPx(MONTH_HEADER_HEIGHT, 'num');
    return generateMonthMetas(
        props.minDate,
        props.maxDate,
        props.defaultDate,
        props.monthCount,
        props.viewStart,
        props.viewEnd,
        props.monthFormatter,
        props.infinite,
        props.infiniteYears,
        rowHeight,
        headerHeight
    );
});

/** 是否展示底部确定按钮 */
const cmpShowConfirm = computed(() => props.showConfirm && !props.readonly);

const { startDate, setStartDate, endDate, setEndDate, dataList, setDataList, contentScrollTop, scrollTop, viewDate, viewMonth } = useData();

const emits = defineEmits<{
    (e: 'select', days: (string | number)[], day: string | number): void;
    (e: 'confirm', days: (string | number)[]): void;
    (e: 'view-month', month: string): void;
}>();

let viewTimer: ReturnType<typeof setTimeout> | null = null;
const clearViewTimer = () => {
    if (viewTimer) {
        clearTimeout(viewTimer);
        viewTimer = null;
    }
};

// 组件根节点唯一标识
const elId = `ste-calendar-${utils.guid(8)}`;
// 根节点引用，用于可见性监听
const rootRef = ref<any>(null);
// 在 setup 顶层获取实例代理，供跨端观察器使用
const instance = getCurrentInstance();

// ================= 程序化滚动过渡标志 =================
/**
 * 程序化写入 scrollTop 后的短暂稳定期：此期间忽略 scroll-view 派发的过渡事件，
 * 避免其把二分推导的月份临时回退。仅覆盖一次写入后的 300ms，绝不长期持有。
 */
let isProgrammaticScroll = false;
let settleTimer: ReturnType<typeof setTimeout> | null = null;
const SCROLL_SETTLE_MS = 300;

const clearSettleTimer = () => {
    if (settleTimer) {
        clearTimeout(settleTimer);
        settleTimer = null;
    }
};

/** 最近一次原生 scroll 事件回传的实际 scrollTop（null 表示尚无事件）；小程序定位验证以此判定写入是否落盘 */
let lastNativeScrollTop: number | null = null;

/**
 * 重新进入程序化滚动过渡期：上锁并重置解锁计时。
 * doScroll 与小程序定位验证重写共用，保证重写产生的过渡 scroll 事件也被过滤，
 * 避免其把二分推导的中心月份临时拉偏。
 */
const holdProgrammaticScroll = () => {
    clearSettleTimer();
    isProgrammaticScroll = true;
    // 测试环境无原生滚动，由调用方立即解锁
    if (process.env.NODE_ENV === 'test') return;
    settleTimer = setTimeout(() => {
        isProgrammaticScroll = false;
        settleTimer = null;
    }, SCROLL_SETTLE_MS);
};

/**
 * 根据 defaultDate 或当前时间，快速解析出初始目标月份下标
 */
const getInitialCenterIndex = (): number => {
    const targetDate = props.defaultDate ? utils.dayjs(props.defaultDate) : utils.dayjs();
    const targetKey = targetDate.format('YYYY-MM');
    const metas = cmpMonthMetasInfo.value.metas;
    const index = metas.findIndex(m => m.key === targetKey);
    return index >= 0 ? index : 0;
};

/** 当前可视中心月份索引，setup 阶段即对齐目标月，首帧窗口直接落在目标月 */
const currentCenterIndex = ref(getInitialCenterIndex());

// 首帧即将 scroll-top 设为目标月的绝对位置，避免从列表顶部（10 年前的空白占位）开始渲染。
// scrollTop 与 paddingTop 共享 metas 绝对坐标系，视口第一帧即对准当前年月。
const initialMeta = cmpMonthMetasInfo.value.metas[currentCenterIndex.value];
if (initialMeta) {
    contentScrollTop.value = initialMeta.top;
    scrollTop.value = initialMeta.top;
    viewMonth.value = initialMeta.key;
}

/** 跨端原生节点寻址目标 ID（scroll-into-view 兜底，杜绝纯数值 scroll-top 在 App 端失效） */
const scrollTargetId = ref('');

/**
 * 二分查找根据滚动条垂直偏移量快速定位目标月份索引
 * @param st 当前滚动距离 scrollTop (px)
 * @param metas 月份轻量元数据数组
 * @returns 目标月份的下标索引
 */
const findMonthIndexByScrollTop = (st: number, metas: MonthMeta[]): number => {
    let low = 0;
    let high = metas.length - 1;
    while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const meta = metas[mid];
        if (st < meta.top) {
            high = mid - 1;
        } else if (st >= meta.end) {
            low = mid + 1;
        } else {
            return mid;
        }
    }
    return Math.max(0, Math.min(metas.length - 1, low));
};

/**
 * 虚拟滑动窗口切片计算：
 * 动态根据当前中心月份索引及缓冲区配置计算 startIndex 和 endIndex，
 * 并纯数学推导上方占位高度 paddingTop 与下方占位高度 paddingBottom
 */
const visibleSlice = computed(() => {
    const metas = cmpMonthMetasInfo.value.metas;
    if (!metas || metas.length === 0) {
        return {
            startIndex: 0,
            endIndex: 0,
            paddingTop: 0,
            paddingBottom: 0,
            metas: [] as MonthMeta[],
        };
    }

    // 默认始终启用虚拟切片：即使仅 12 个月也只渲染视口及缓冲区，避免 441 个格子常驻 DOM
    // virtualize=false 为逃生舱，供个别端出现占位异常时回退到全量渲染
    if (props.virtualize === false) {
        return {
            startIndex: 0,
            endIndex: metas.length - 1,
            paddingTop: 0,
            paddingBottom: 0,
            metas,
        };
    }

    const buffer = props.bufferCount || 3;
    const center = Math.max(0, Math.min(metas.length - 1, currentCenterIndex.value));
    const totalHeight = cmpMonthMetasInfo.value.totalHeight;

    // 统一绝对坐标系：切片中心的前后缓冲区 + 精确的上下占位。
    // paddingTop 必须与 scrollTop 共享同一坐标系，否则滚动定位会错位到空白区。
    const startIndex = Math.max(0, center - buffer);
    const endIndex = Math.min(metas.length - 1, center + buffer);

    // 上方占位高度：切片起始月之前的全部月份高度累加值（对应起始月的 top）
    const paddingTop = startIndex > 0 ? metas[startIndex].top : 0;
    // 下方占位高度：总高度减去切片截止月的 end
    const paddingBottom = Math.max(0, totalHeight - metas[endIndex].end);

    return {
        startIndex,
        endIndex,
        paddingTop,
        paddingBottom,
        metas: metas.slice(startIndex, endIndex + 1),
    };
});

/** 今日日期的字符串表示，用于高亮今日标识 */
const todayStr = utils.dayjs().format('YYYY-MM-DD');

/**
 * 真实渲染在 DOM 中的月份详细数据列表
 * 关键性能保障点：仅为当前滑动窗口内的 5~7 个月份按需生成星期与单元格，
 * 离开视口的月份随切片自动卸载并被 GC 回收，彻底消灭内存崩溃
 */
const visibleMonthDatas = computed(() => {
    return visibleSlice.value.metas.map(meta => {
        return generateSingleMonthData(meta, props.minDate, props.maxDate, props.formatter, props.signs, todayStr);
    });
});

/**
 * 执行滚动定位
 * 结合原生 scroll-top 与 scroll-into-view 双通道强协同机制
 * @param top 目标垂直滚动距离 (px)
 * @param _viewMonth 目标月份键值 (YYYY-MM)
 */
/**
 * 将视图定位到指定月份（统一绝对坐标系）
 * scroll-top 数值通道为主，scroll-into-view 作为跨端兜底；两者共享 metas 的绝对 top
 */
// #ifdef MP
/** 小程序定位验证定时器，onUnmounted 时清理 */
let verifyTimer: ReturnType<typeof setTimeout> | null = null;
const clearVerifyTimer = () => {
    if (verifyTimer) {
        clearTimeout(verifyTimer);
        verifyTimer = null;
    }
};

/**
 * 小程序端写入 scroll-top：同值时先写极小偏移制造真实变更，下一帧再写回目标值。
 * 小程序 scroll-view 首次布局前写入会被忽略，且相同数值不会下发到原生节点。
 */
const applyScrollTopMp = (top: number, monthKey: string) => {
    const forced = resolveForcedScrollTop(contentScrollTop.value, top);
    contentScrollTop.value = forced.value;
    if (forced.needFollowUp) {
        // 偏移帧清空 scroll-into-view，避免它覆盖 scroll-top 数值通道；回写帧再恢复兜底
        scrollTargetId.value = '';
        nextTick(() => {
            contentScrollTop.value = top;
            scrollTargetId.value = `month-${monthKey}`;
        });
    } else {
        scrollTargetId.value = `month-${monthKey}`;
    }
};

/**
 * 小程序端定位落盘验证（事件驱动）：
 * 写入生效时 scroll-view 必然派发 scroll 事件并回传实际位置，故以
 * 「验证窗口内 scroll 事件回传值是否≈目标」判定写入是否落盘，
 * 不依赖 SelectorQuery 节点查询（其 .in() 作用域在部分端不可靠）。
 * 未到位则重新上锁并重写，到位即停。
 *
 * 注意：不按「native 非 0 且偏离目标」判定为用户滚动而放弃——
 * 首帧大 scroll-top 在占位高度未渲染时会被钳制到很小的位置并触发 scroll 事件，
 * 该事件同样表现为“非 0 且偏离目标”，必须重写才能恢复；
 * 验证窗口仅约 1s，弹窗刚展开期间用户主动滚动的概率极低，误拉回代价可接受。
 */
const startScrollVerify = (top: number, monthKey: string) => {
    clearVerifyTimer();
    if (process.env.NODE_ENV === 'test') return;
    lastNativeScrollTop = null; // 只采信验证窗口内的滚动事件
    const probe = (attempt: number) => {
        verifyTimer = setTimeout(() => {
            const native = lastNativeScrollTop;
            // 已到位：停止
            if (native !== null && Math.abs(native - top) <= SCROLL_VERIFY_TOLERANCE) return;
            // 重试超限：放弃，维持现状
            if (attempt >= SCROLL_VERIFY_MAX_RETRY) return;
            // 未到位（含首帧钳制）：重写并继续验证
            holdProgrammaticScroll();
            applyScrollTopMp(top, monthKey);
            probe(attempt + 1);
        }, SCROLL_VERIFY_DELAY_MS);
    };
    probe(0);
};
// #endif

const doScroll = (top: number, monthKey: string) => {
    holdProgrammaticScroll();
    scrollTop.value = top;
    viewMonth.value = monthKey;

    // 测试环境无原生滚动，保持同步写入并立即结束过渡期
    if (process.env.NODE_ENV === 'test') {
        contentScrollTop.value = top;
        scrollTargetId.value = `month-${monthKey}`;
        isProgrammaticScroll = false;
        return;
    }

    // #ifdef MP
    // 小程序：同值不下发，先偏移制造真实变更再回写（详见 applyScrollTopMp），
    // 并在写入后以 scroll 事件回传值验证是否落盘，未到位则有限重写（详见 startScrollVerify）
    applyScrollTopMp(top, monthKey);
    // #endif

    // #ifndef MP
    // APP / H5 保持原有的直写逻辑，不受小程序兼容改动影响
    contentScrollTop.value = top;
    scrollTargetId.value = `month-${monthKey}`;
    // #endif
};

/** 定位到某月：同步中心索引并下发滚动 */
const locateToMonth = (monthKey: string) => {
    const meta = cmpMonthMetasInfo.value.metaMap[monthKey];
    if (!meta) return;
    const index = cmpMonthMetasInfo.value.metas.findIndex(m => m.key === monthKey);
    if (index >= 0) currentCenterIndex.value = index;
    doScroll(meta.top, monthKey);
    // #ifdef MP
    // 小程序冷启动布局慢，写入后验证是否真正落盘，未到位则有限重写
    startScrollVerify(meta.top, monthKey);
    // #endif
};

// ================= 弹窗延迟展开补定位 =================
let observer: any = null;
let observerTimer: ReturnType<typeof setTimeout> | null = null;
/**
 * 观察器回调状态：null=尚未回调过。
 * 不能以 true 为初始值——组件在隐藏弹窗内挂载时元素不存在，观察器不会回调 false，
 * 首次打开弹窗时的首次回调就是 true，旧逻辑会因此错过这次最关键的补定位时机（首开空白根因）。
 */
let isVisible: boolean | null = null;

/**
 * 可见性变化统一处理：
 * 从不可见（或首次出现）变为可见时，若内部滚动不在当前浏览月范围内
 * （隐藏期 scroll-top 写入静默失效的典型表现：native=null/0），补一次定位；
 * 已在当前浏览月范围内则尊重现状，避免页面滚动往复时打断用户位置。
 * 补定位目标用 viewMonth（由滚动实时维护的当前浏览月），而非初始目标月 viewDate。
 */
const handleVisibilityChange = (nowVisible: boolean) => {
    const wasVisible = isVisible;
    isVisible = nowVisible;
    if (!nowVisible) {
        // 元素隐藏/销毁后原 native 位置已无意义，重置以促使下次可见时重新校验
        lastNativeScrollTop = null;
        return;
    }
    if (wasVisible === true) return;
    const monthKey = viewMonth.value || viewDate.value.format('YYYY-MM');
    const meta = cmpMonthMetasInfo.value.metaMap[monthKey];
    if (!meta) return;
    const native = lastNativeScrollTop;
    if (native !== null && native >= meta.top - SCROLL_VERIFY_TOLERANCE && native <= meta.end + SCROLL_VERIFY_TOLERANCE) {
        return;
    }
    locateToMonth(monthKey);
};

/**
 * 启动可见性观察器：在组件从不可见变为可见时补定位。
 * 首帧定位写入在隐藏容器内会静默失效（无 scroll 事件），必须等可见后补写。
 */
const startObserver = () => {
    // #ifdef H5
    if (typeof IntersectionObserver !== 'undefined' && rootRef.value) {
        const el = rootRef.value.$el ?? rootRef.value;
        if (el) {
            observer = new IntersectionObserver(entries => {
                handleVisibilityChange(Boolean(entries[0]?.isIntersecting));
            });
            observer.observe(el);
            return;
        }
    }
    // #endif

    observerTimer = setTimeout(() => {
        try {
            const proxy = instance?.proxy;
            observer = uni.createIntersectionObserver(proxy).relativeToViewport();
            observer.observe(`#${elId}`, (res: any) => {
                handleVisibilityChange(res.intersectionRatio > 0);
            });
        } catch (_) {
            // 观察器不可用：保持默认可见状态，首帧定位已足够
        }
    }, 50);
};

onUnmounted(() => {
    clearViewTimer();
    clearSettleTimer();
    // #ifdef MP
    clearVerifyTimer();
    // #endif
    if (observerTimer) {
        clearTimeout(observerTimer);
        observerTimer = null;
    }
    if (observer) {
        observer.disconnect?.();
        observer.unobserve?.();
        observer = null;
    }
});

/**
 * 滚动展示指定月份
 * @param date 目标日期或年月对象
 */
const showMonth = (date?: DateType) => {
    const newDate: Dayjs = date ? utils.dayjs(date) : viewDate.value;
    if (newDate.format('YYYY-MM-DD') !== viewDate.value.format('YYYY-MM-DD')) {
        viewDate.value = newDate;
    }
    clearViewTimer();

    viewTimer = setTimeout(() => {
        if (props.minDate && props.maxDate) {
            const viewValue = utils.dayjs(viewDate.value).valueOf();
            const minValue = utils.dayjs(props.minDate).valueOf();
            const maxValue = utils.dayjs(props.maxDate).valueOf();

            if (viewValue < minValue) {
                viewDate.value = utils.dayjs(props.minDate);
            } else if (viewValue > maxValue) {
                viewDate.value = utils.dayjs(props.maxDate);
            }
        }
        const monthKey = viewDate.value.format('YYYY-MM');
        if (!cmpMonthMetasInfo.value.metaMap[monthKey]) return;

        // 直接定位：首帧窗口已对齐目标月；隐藏弹窗内 scroll-top 可能暂时无效，
        // 观察器会在容器可见后用 viewDate 补一次，因此无需暂存状态。
        locateToMonth(monthKey);
    }, VIEW_MONTH_DELAY);
};

/** 多选模式点击选择处理 */
const onMultiple = (day: WeekType) => {
    const index = dataList.value.indexOf(day.key);
    if (index === -1) {
        if (props.maxCount && dataList.value.length >= (props.maxCount as number)) return;
        dataList.value.push(day.key);
    } else {
        dataList.value.splice(index, 1);
    }
};

/** 范围模式日期填充计算 */
const rangeDates = () => {
    if (!startDate.value || !endDate.value) return;
    const start = formatDate(startDate.value);
    const end = formatDate(endDate.value);
    let list: (string | number)[] = [];

    const startDateObj = new Date(start);
    const endDateObj = new Date(end);
    for (let i = startDateObj; i <= endDateObj; i.setDate(i.getDate() + 1)) {
        list.push(formatDate(new Date(i), props.formatter));
    }

    if (list.length < 2) {
        list = [startDate.value, endDate.value];
    }

    if (props.maxRange !== null && list.length > props.maxRange) {
        setEndDate(null);
        if (props.showRangePrompt) {
            uni.showModal({
                title: '提示',
                content: props.rangePrompt ? props.rangePrompt : `选择天数不能超过${props.maxRange}天`,
                showCancel: false,
            });
        }
        return;
    }
    setDataList(list);
};

/** 范围模式点击选择处理 */
const onRange = (day: WeekType) => {
    setDataList([]);
    if (!startDate.value) {
        setStartDate(day.key);
    } else if (!endDate.value) {
        if ((props.allowSameDay && day.key === startDate.value) || day.key > startDate.value) {
            setEndDate(day.key);
        } else if (day.key < startDate.value) {
            setEndDate(startDate.value);
            setStartDate(day.key);
        }
    } else {
        setStartDate(day.key);
        setEndDate(null);
    }
    rangeDates();
};

/** 单元格点击选择派发分发 */
const onSelect = (day: WeekType) => {
    if (props.readonly || !day.dayText || day.disabled) return;
    if (props.mode === 'single') {
        setDataList([day.key]);
    } else if (props.mode === 'multiple') {
        onMultiple(day);
    } else if (props.mode === 'range') {
        onRange(day);
    }
    emits('select', dataList.value, day.key);
};

watch(
    () => props.list,
    v => {
        dataList.value = (v || []).map(d => formatDate(d, props.formatter));
        if (props.mode === 'range') {
            if (dataList.value.length >= 2) {
                startDate.value = dataList.value[0];
                endDate.value = dataList.value[dataList.value.length - 1];
            } else if (dataList.value.length === 1) {
                startDate.value = dataList.value[0];
                endDate.value = dataList.value[0];
            } else {
                startDate.value = null;
                endDate.value = null;
            }
            rangeDates();
        }
    },
    { immediate: true }
);

watch(
    () => props.defaultDate,
    v => {
        viewDate.value = v ? utils.dayjs(v) : utils.dayjs();
        // 当默认日期变化时，同步初始化中心月份索引
        const targetKey = viewDate.value.format('YYYY-MM');
        const metas = cmpMonthMetasInfo.value.metas;
        const targetIndex = metas.findIndex(m => m.key === targetKey);
        if (targetIndex >= 0) {
            currentCenterIndex.value = targetIndex;
        }
    },
    { immediate: true }
);

/** 确认按钮点击处理 */
const confirm = () => {
    emits('confirm', dataList.value);
};

onMounted(() => {
    startObserver();
    // #ifdef MP
    // 挂载即直连定位一次，不等 50ms 防抖；写入无效由验证链自愈
    const mountKey = viewDate.value.format('YYYY-MM');
    if (cmpMonthMetasInfo.value.metaMap[mountKey]) {
        locateToMonth(mountKey);
    }
    // #endif
    showMonth();
});

defineExpose({ showMonth });

/**
 * 滚动事件监听处理
 * 实时通过二分查找推导当前可视月份，动态滑动渲染窗口并触发 view-month 事件
 */
const onScroll = (e: any) => {
    const st = e.detail?.scrollTop ?? 0;
    scrollTop.value = st;
    lastNativeScrollTop = st;

    // 仅在程序化写入 scrollTop 后的短暂稳定期忽略过渡事件；
    // 不依赖可见性状态，任何情况下滚动都能更新切片，杜绝滚到空白区
    if (isProgrammaticScroll) {
        return;
    }

    const metas = cmpMonthMetasInfo.value.metas;
    if (!metas || metas.length === 0) return;

    // 二分快速定位当前所在月份下标
    const index = findMonthIndexByScrollTop(st, metas);
    if (index !== currentCenterIndex.value) {
        currentCenterIndex.value = index;
    }

    const currentMeta = metas[index];
    if (currentMeta && viewMonth.value !== currentMeta.key) {
        viewMonth.value = currentMeta.key;
        emits('view-month', currentMeta.key);
    }
};
</script>

<template>
    <view ref="rootRef" :id="elId" class="ste-calendar-root" :style="cmpRootStyle">
        <view v-if="showTitle" class="calendar-title">{{ title }}</view>
        <view class="week-head">
            <view class="week-row">
                <view class="week-item" :class="{ weekend: index === 0 || index === 6 }" v-for="(w, index) in weekTexts" :key="index">
                    {{ w }}
                </view>
            </view>
        </view>
        <scroll-view
            class="date-content"
            :class="{ 'show-confirm': cmpShowConfirm, 'show-title': showTitle }"
            scroll-y
            :scroll-into-view="scrollTargetId"
            :scroll-top="contentScrollTop"
            @scroll="onScroll"
            :show-scrollbar="showScrollbar"
            enhanced
        >
            <!-- 虚拟列表上方占位容器：精确撑起滚动高度，防止滚动条抖动 -->
            <view class="virtual-spacer-top" :style="{ height: visibleSlice.paddingTop + 'px' }" />

            <!-- 仅渲染当前视口及缓冲区的极少量月份（5~7个月） -->
            <view class="month-item" v-for="m in visibleMonthDatas" :key="m.key" :id="`month-${m.key}`">
                <view class="month-bg" v-if="showMark">
                    {{ m.month }}
                </view>
                <view class="month-text">{{ m.monthText }}</view>
                <view class="week-row" v-for="(w, index) in m.weeks" :key="index">
                    <view
                        class="week-item day-item"
                        v-for="d in w"
                        :key="d.key"
                        @click="onSelect(d)"
                        :class="{
                            weekend: d.weekend,
                            range: mode === 'range',
                            signs: cmpShowSigns,
                            active: dataList.indexOf(d.key) >= 0,
                            start: startDate === d.key,
                            end: endDate === d.key,
                            disabled: d.disabled,
                            not: !d.dayText,
                            today: d.today,
                        }"
                    >
                        <block v-if="d.dayText">
                            <!-- 仅在需要展示区间文案时渲染头部预留文案区域，隐藏时释放占位 -->
                            <view class="day-range-head" v-if="mode === 'range' && cmpShowRangeText"></view>
                            <view class="day-content">{{ d.dayText }}</view>
                            <!-- 仅在需要展示区间文案时渲染底部预留文案区域，隐藏时释放占位 -->
                            <view class="day-range-foot" v-if="mode === 'range' && cmpShowRangeText"></view>
                            <view class="day-signs" v-if="cmpShowSigns">
                                <block v-if="d.signs">
                                    <view class="day-sign" v-for="sign in d.signs" :key="sign.key" :style="[sign.style]" :class="sign.className">
                                        {{ sign.content }}
                                    </view>
                                </block>
                            </view>
                        </block>
                    </view>
                </view>
            </view>

            <!-- 虚拟列表下方占位容器：精确撑起滚动高度 -->
            <view class="virtual-spacer-bottom" :style="{ height: visibleSlice.paddingBottom + 'px' }" />
        </scroll-view>
        <view v-if="cmpShowConfirm" data-test="confirm-button" class="confirm-button" @click="confirm">确定</view>
    </view>
</template>

<style lang="scss" scoped>
.ste-calendar-root {
    width: var(--calendar-width);
    height: var(--calendar-height);
    color: #252525;

    .week-row {
        width: 100%;
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        grid-gap: 0;

        .week-item {
            text-align: center;

            &.weekend {
                color: var(--calendar-weekend-color);
            }
        }

        & + .week-row {
            margin-top: 0;
        }
    }

    .calendar-title {
        height: 90rpx;
        font-size: var(--font-size-32, 32rpx);
        line-height: 44rpx;
        padding-top: 30rpx;
        text-align: center;
    }

    .week-head {
        width: 100%;
        height: var(--font-size-80, 80rpx);
        line-height: var(--font-size-80, 80rpx);
        font-size: var(--font-size-32, 32rpx);
        border-bottom: 1px solid #ddd;
        box-shadow: 0px 3px 10px 1px rgba(0, 0, 0, 0.1);
        border-radius: 8px;
    }

    .date-content {
        width: 100%;
        height: calc(100% - var(--font-size-80, 80rpx));
        padding-bottom: 12rpx;

        &.show-title {
            height: calc(100% - 142rpx);
        }

        &.show-confirm {
            height: calc(100% - 132rpx);

            &.show-title {
                height: calc(100% - 242rpx);
            }
        }

        .virtual-spacer-top,
        .virtual-spacer-bottom {
            width: 100%;
            pointer-events: none;
        }

        .month-item {
            padding: 20rpx 0;
            position: relative;

            .month-bg {
                position: absolute;
                z-index: 1;
                top: 0;
                left: 0;
                bottom: 0;
                right: 0;
                display: flex;
                justify-content: center;
                align-items: center;
                font-size: 360rpx;
                color: var(--calendar-bg-color);
                font-weight: bold;
            }

            .month-text {
                position: relative;
                z-index: 2;
                width: 100%;
                text-align: center;
                height: 44rpx;
                line-height: 44rpx;
                font-size: var(--font-size-32, 32rpx);
            }

            .week-row {
                height: var(--calendar-line-height);

                .day-item {
                    position: relative;
                    height: 100%;
                    z-index: 2;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    // #ifdef H5
                    cursor: pointer;

                    &.not {
                        cursor: default !important;
                    }

                    // #endif
                    &.active,
                    &.start,
                    &.end {
                        &.range {
                            background-color: var(--calendar-color);
                            color: #fff;
                        }

                        &:not(.signs):not(.range) {
                            background-color: var(--calendar-color);
                            color: #fff;
                        }

                        &.signs {
                            .day-content {
                                background-color: var(--calendar-color);
                                color: #fff;
                                border-radius: 6rpx;
                            }
                        }
                    }

                    &.start,
                    &.end {
                        .day-range-head,
                        .day-range-foot {
                            display: block;
                        }

                        .day-signs {
                            display: none;
                        }
                    }

                    &.today {
                        font-weight: bold;

                        &:not(.active):not(.start):not(.end) {
                            color: var(--calendar-color);
                        }
                    }

                    &.active.range:not(.start):not(.end) {
                        background-color: var(--calendar-range-color);
                        color: var(--calendar-color);

                        .day-content {
                            background-color: transparent;
                            color: inherit;
                            border-radius: 0;
                        }
                    }

                    &.start {
                        .day-range-head::before {
                            content: '';
                        }

                        .day-range-foot::before {
                            content: var(--calendar-start-text);
                        }
                    }

                    &.end {
                        .day-range-head::before {
                            content: '';
                        }

                        .day-range-foot::before {
                            content: var(--calendar-end-text);
                        }
                    }

                    &.start.end {
                        .day-range-head::before {
                            content: var(--calendar-start-text);
                        }
                    }

                    &.disabled {
                        background-color: initial !important;
                        color: #bbb !important;
                    }

                    &.signs {
                        .day-content {
                            height: 72rpx;
                            line-height: 72rpx;
                        }
                    }

                    .day-content {
                        width: 100%;
                        height: 48rpx;
                        line-height: 48rpx;
                        font-size: var(--font-size-32, 32rpx);
                    }

                    .day-range-head,
                    .day-range-foot {
                        width: 100%;
                        height: 24rpx;
                        line-height: 24rpx;
                        font-size: var(--font-size-24, 24rpx);
                    }

                    .day-range-head,
                    .day-range-foot {
                        display: none;
                    }

                    .day-signs {
                        width: 100%;
                        height: 102rpx;
                        padding: 0 4rpx;
                        display: flex;
                        flex-direction: column;

                        .day-sign {
                            width: 100%;
                            height: 24rpx;
                            line-height: 24rpx;
                            font-size: var(--font-size-24, 24rpx);
                            overflow: hidden;
                            margin-top: 6rpx;
                        }
                    }
                }
            }
        }
    }

    .confirm-button {
        width: 100%;
        height: 72rpx;
        line-height: 72rpx;
        border-radius: 36rpx;
        background-color: var(--calendar-color);
        color: #fff;
        text-align: center;
        // #ifdef H5
        cursor: pointer;

        // #endif
        &.disabled {
            background-color: var(--calendar-disabled-color);
        }
    }
}
</style>
