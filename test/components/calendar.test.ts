import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import Calendar from '../../src/uni_modules/stellar-ui-plus/components/ste-calendar/ste-calendar.vue';
import utils from '../../src/uni_modules/stellar-ui-plus/utils/utils';
import { resolveForcedScrollTop } from '../../src/uni_modules/stellar-ui-plus/components/ste-calendar/date';

describe('Calendar Component', async () => {
	const wrapper = mount(Calendar, {
		props: {
			title: '选择日期',
			showTitle: true,
			list: [],
			mode: "single",
			startText: "开始",
			endText: "结束",
			color: "#0090ff",
			weekendColor: "#ff0000",
			minDate: "2022-01-01",
			maxDate: "2022-12-31",
			defaultDate: "2022-01-01",
			monthCount: 0,
			maxCount: 0,
			formatter: "YYYY-MM-DD",
			showMark: true,
			readonly: false,
			maxRange: 0,
			rangePrompt: "请选择日期范围",
			showRangePrompt: true,
			allowSameDay: true,
			showConfirm: true,
			signs: {},
		},
	});
	await nextTick();

	test('title', async () => {
		const title = wrapper.find('.calendar-title');
		expect(title.text()).toBe('选择日期');
	});

	test('showTitle', async () => {
		const title = wrapper.find('.calendar-title');
		expect(title.exists()).toBe(true);
	});

	test('list', async () => {
		expect(wrapper.props('list')).toEqual([]);
	})
	test('mode', async () => {
		expect(wrapper.props('mode')).toBe('single');
	})
	test('startText', async () => {
		expect(wrapper.props('startText')).toBe('开始');
	})
	test('endText', async () => {
		expect(wrapper.props('endText')).toBe('结束');
	})
	test('color', async () => {
		expect(wrapper.props('color')).toBe('#0090ff');
	})
	test('weekendColor', async () => {
		expect(wrapper.props('weekendColor')).toBe('#ff0000');
	})
	test('minDate', async () => {
		expect(wrapper.props('minDate')).toBe('2022-01-01');
	})
	test('maxDate', async () => {
		expect(wrapper.props('maxDate')).toBe('2022-12-31');
	})
	test('defaultDate', async () => {
		expect(wrapper.props('defaultDate')).toBe('2022-01-01');
	})
	test('monthCount', async () => {
		expect(wrapper.props('monthCount')).toBe(0);
	})
	test('maxCount', async () => {
		expect(wrapper.props('maxCount')).toBe(0);
	})
	test('formatter', async () => {
		expect(wrapper.props('formatter')).toBe('YYYY-MM-DD');
	})
	test('showMark', async () => {
		expect(wrapper.props('showMark')).toBe(true);
	})
	test('readonly', async () => {
		expect(wrapper.props('readonly')).toBe(false);
	})
	test('maxRange', async () => {
		expect(wrapper.props('maxRange')).toBe(0);
	})
	test('rangePrompt', async () => {
		expect(wrapper.props('rangePrompt')).toBe('请选择日期范围');
	})
	test('showRangePrompt', async () => {
		expect(wrapper.props('showRangePrompt')).toBe(true);
	})
	test('allowSameDay', async () => {
		expect(wrapper.props('allowSameDay')).toBe(true);
	})
	test('showConfirm', async () => {
		const btn = wrapper.find('[data-test="confirm-button"]');
		expect(btn.exists()).toBe(true);
	})
	test('signs', async () => {
		expect(wrapper.props('signs')).toEqual({});
	})
	test('showRangeText', async () => {
		expect(wrapper.props('showRangeText')).toBe(true);
	})
	test('rangeColor', async () => {
		expect(wrapper.props('rangeColor')).toBe('');
	})
	test('monthFormatter default value', async () => {
		expect(wrapper.props('monthFormatter')).toBe('YYYY年MM月');
		// 目标月（defaultDate）必须落在渲染窗口内，且格式化正确
		const texts = wrapper.findAll('.month-text').map(m => m.text());
		expect(texts).toContain('2022年01月');
	})
	test('monthFormatter custom format and callback', async () => {
		const customWrapper = mount(Calendar, {
			props: {
				minDate: '2024-05-01',
				maxDate: '2024-05-31',
				defaultDate: '2024-05-01',
				monthFormatter: 'YYYY-MM',
			},
		});
		await nextTick();
		const texts = customWrapper.findAll('.month-text').map(m => m.text());
		expect(texts).toContain('2024-05');

		const fnWrapper = mount(Calendar, {
			props: {
				minDate: '2024-05-01',
				maxDate: '2024-05-31',
				defaultDate: '2024-05-01',
				monthFormatter: (d) => `Year ${d.year()} Month ${d.month() + 1}`,
			},
		});
		await nextTick();
		const fnTexts = fnWrapper.findAll('.month-text').map(m => m.text());
		expect(fnTexts).toContain('Year 2024 Month 5');
	})

	test('virtual sliding window with large span (100 years / 1200 months)', async () => {
		// 跨度 100 年（从 1970-01-01 到 2070-12-31，共 1212 个月）
		const largeWrapper = mount(Calendar, {
			props: {
				viewStart: '1970-01-01',
				viewEnd: '2070-12-31',
				defaultDate: '2026-10-01',
				bufferCount: 2,
			},
		});
		await nextTick();

		// 验证 DOM 中渲染的月份数量恒定（2 * bufferCount + 1 = 5 个月），绝不膨胀到 1200+
		const months = largeWrapper.findAll('.month-item');
		expect(months.length).toBeLessThanOrEqual(5);
		expect(months.length).toBeGreaterThan(0);

		// 验证虚拟上下占位容器存在
		const spacerTop = largeWrapper.find('.virtual-spacer-top');
		const spacerBottom = largeWrapper.find('.virtual-spacer-bottom');
		expect(spacerTop.exists()).toBe(true);
		expect(spacerBottom.exists()).toBe(true);
	})

	test('infinite scroll mode', async () => {
		// 开启前后无限滚动模式
		const infiniteWrapper = mount(Calendar, {
			props: {
				infinite: true,
				infiniteYears: 15,
				bufferCount: 3,
				defaultDate: '2026-10-01',
			},
		});
		await nextTick();

		expect(infiniteWrapper.props('infinite')).toBe(true);
		expect(infiniteWrapper.props('infiniteYears')).toBe(15);
		expect(infiniteWrapper.props('bufferCount')).toBe(3);

		// 即使前后扩展各 15 年（共 30 年 360 个月），DOM 节点恒定（至多 7 个月）
		const months = infiniteWrapper.findAll('.month-item');
		expect(months.length).toBeLessThanOrEqual(7);
	})

	test('infinite scroll is on by default and anchors current month', async () => {
		const defaultWrapper = mount(Calendar);
		await nextTick();
		expect(defaultWrapper.props('infinite')).toBe(true);
		const currentMonth = utils.dayjs().format('YYYY-MM');
		// 当前年月必须落在首帧渲染窗口内（center ± buffer），而非列表顶部
		const ids = defaultWrapper.findAll('.month-item').map(m => m.attributes('id'));
		expect(ids).toContain(`month-${currentMonth}`);
		expect(ids.length).toBeGreaterThan(0);
		expect(ids.length).toBeLessThanOrEqual(7);
	})

	test('virtualize=false falls back to full render', async () => {
		const fullWrapper = mount(Calendar, {
			props: { virtualize: false, infinite: false, defaultDate: '2026-10-01' },
		});
		await nextTick();
		expect(fullWrapper.findAll('.month-item').length).toBe(12);
	})

	test('virtual window keeps paddingTop in the same absolute coordinate system', async () => {
		const wrapper = mount(Calendar, {
			props: {
				infinite: true,
				infiniteYears: 10,
				bufferCount: 2,
				defaultDate: '2026-10-01',
			},
		});
		await nextTick();
		// 目标月必须落在渲染窗口内（center ± buffer），确保定位后视口能对准它
		const ids = wrapper.findAll('.month-item').map(m => m.attributes('id'));
		expect(ids).toContain('month-2026-10');
		// paddingTop 必须大于 0（绝对坐标），与 scrollTop 共享坐标系，避免超界到空白区
		const spacerStyle = wrapper.find('.virtual-spacer-top').attributes('style');
		expect(spacerStyle).toMatch(/height: [1-9]\d*px/);
	})

	test('forced scroll-top nudges only when target equals current (mini program fix)', () => {
		// 目标与当前相同：先写极小偏移制造真实变更，下一帧再写回目标
		const same = resolveForcedScrollTop(44000, 44000);
		expect(same.value).toBe(43998);
		expect(same.needFollowUp).toBe(true);

		// 目标与当前不同：直接写入目标，无需二次写回
		const diff = resolveForcedScrollTop(0, 44000);
		expect(diff.value).toBe(44000);
		expect(diff.needFollowUp).toBe(false);

		// 目标为 0 且当前也为 0：需正向偏移制造变更，不能仍是 0
		const atTop = resolveForcedScrollTop(0, 0);
		expect(atTop.value).toBe(2);
		expect(atTop.needFollowUp).toBe(true);
	})
});


