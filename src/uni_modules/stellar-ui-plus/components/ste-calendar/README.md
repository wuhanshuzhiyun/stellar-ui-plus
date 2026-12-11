# Calendar 日历

此组件用于单个选择日期，范围选择日期等

---$

## 基础用法

- 属性`height`用于设置日历的高度，单位为`rpx`，默认`100%`
- 属性`showTitle`用于设置是否显示日历的标题，默认`true`
- 属性`title`用户设置日历的标题，默认`日期选择`
- 日历默认开启前后无限滚动（`infinite=true`）并定位到当前年月（`defaultDate` 默认当天）
- 事件`confirm`用于监听用户点击确定按钮事件，参数为选中的日期数组

```html
<script setup lang="ts">
    const handleConfirm = (v: (string | number)[]) => {
        toast.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-calendar height="720" :showTitle="false" @confirm="handleConfirm" />
</template>
```

## 结合弹窗使用

日历在弹窗内建议显式设置 `:keepContent="false"`，让弹窗关闭后销毁内容，避免隐藏状态下多个日历实例常驻 DOM。组件内部基于可见性观察器定位，弹窗展开、节点进入视口后会自动对齐目标月份，无需手动干预滚动距离。

## 基础使用

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">默认(单个日期)</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 多个日期

- 属性`mode`用于设置日历的模式，可选值`single`、`multiple`、`range`，默认`single`
    - 设置为`multiple`可以选择多个日期

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">多个日期</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="multiple" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 日期范围

- 属性`mode`用于设置日历的模式，可选值`single`、`multiple`、`range`，默认`single`
    - 设置为`range`可以选择日期范围

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">日期范围</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="range" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 自定义主题色

- 属性`color`可以设置日历的主题色，包括周末日期颜色、日期选中颜色、日期范围选中颜色、确定按钮颜色

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">自定义主题色</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar color="#3478f6" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 自定义文案

- 属性`title`可以设置标题文案
- 属性`startText`可以设置开始日期的文案，`mode`值为`range`时生效
- 属性`endText`可以设置结束日期的文案，`mode`值为`range`时生效

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">自定义文案</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="range" title="酒店预约" startText="住店" endText="离店" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 隐藏区间文案（紧凑模式）

- 属性`showRangeText`用于控制范围选择器是否展示起止文案（如“开始”、“结束”），默认`true`
- 当设置为`false`时，隐藏“开始”、“结束”文案，并释放单元格上下预留的占位空间，单元格行高紧凑缩小

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">隐藏区间文案（紧凑尺寸）</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="range" :showRangeText="false" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 自定义区间背景色

- 属性`rangeColor`可独立设置范围选择器中间区间的背景色（不含起止日期，起止日期依然使用`color`主题色）
- 未传值时默认使用主题色的 0.2 透明度

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">自定义区间背景色</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="range" color="#0284c7" rangeColor="#e0f2fe" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 日期最大范围

- 属性`minDate`可以设置日期的最小可选范围
- 属性`maxDate`可以设置日期的最大可选范围
- 属性`viewStart`可以设置日期展示的开始时间(月份)
- 属性`viewEnd`可以设置日期展示的结束时间(月份)

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">日期最大范围</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="range" minDate="2024-05-10" maxDate="2024-05-20" view-start="2024-01" view-end="2024-12" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 多选数量限制

- 属性`maxCount`用于设置多选模式下最多可选的日期数量

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">多选数量限制</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="multiple" :maxCount="5" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 多选数量限制

- 属性`maxRange`用于设置范围模式下最多可选的日期数量
- 属性`showRangePrompt`用于设置范围模式下是否显示超出数量时的提示文案
- 属性`rangePrompt`用于设置范围模式下超出数量时的提示文案

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">范围数量限制</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar mode="range" :maxRange="5" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 默认选择日期

- 属性`list`用于设置默认选择的日期

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">默认选择日期</ste-button>
    <ste-popup v-model:show="show" height="60vh" position="bottom">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar :list="[Date.now()]" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 默认展示月份

- 方法`showMonth`用于切换默认展示的月份。弹窗内配合 `:keepContent="false"` 使用时，日历在展开后才挂载，需在 `open-after` 回调中（等组件 ref 就绪后）调用

```html
<script setup lang="ts">
    import { ref } from 'vue';
    import type { RefCalendar } from 'stellar-ui-plus/types/refComponents';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };

    const defaultMonth = ref<RefCalendar>();

    const setViewMonth = () => {
        defaultMonth.value?.showMonth('2024-07');
    };
</script>
<template>
    <ste-button @click="show = true">默认展示月份</ste-button>
    <ste-popup v-model:show="show" position="bottom" height="60vh" @open-after="setViewMonth">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar ref="defaultMonth" minDate="2024-05-20" maxDate="2024-08-01" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 隐藏确定按钮

- 属性`showConfirm`用于设置是否显示确定按钮
- 事件`select`用于监听选择日期的事件

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">隐藏确定按钮</ste-button>
    <ste-popup v-model:show="show" position="bottom" height="60vh">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar minDate="2024-05-20" maxDate="2024-08-01" @select="handleConfirm" :showConfirm="false" />
        </div>
    </ste-popup>
</template>
```

## 只读

- 属性`readonly`用于设置是否只读

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">只读</ste-button>
    <ste-popup v-model:show="show" position="bottom" height="60vh">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar minDate="2024-05-20" maxDate="2024-06-10" readonly :list="['2024-05-21']" />
        </div>
    </ste-popup>
</template>
```

## 隐藏背景月份

- 属性`showMark`用于设置是否显示背景月份

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
            duration: 1500,
        });
    };
</script>
<template>
    <ste-button @click="show = true">隐藏背景月份</ste-button>
    <ste-popup v-model:show="show" position="bottom" height="60vh">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <ste-calendar :showMark="false" @select="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 自定义月份标题格式

- 属性`monthFormatter`用于配置每个月份顶部的标题显示格式，默认`YYYY年MM月`
- 支持传入 Dayjs 格式模板字符串（如 `YYYY-MM`、`YYYY/MM`）或自定义回调函数 `(date) => string`

```html
<template>
    <!-- 显示为形如 2024-05 -->
    <ste-calendar monthFormatter="YYYY-MM" />
</template>
```

## 前后无限滚动 (虚拟长列表)

- 虚拟滑动窗口默认开启（`virtualize=true`），无论默认 12 个月、10 年还是 100 年跨度，页面中始终恒定仅渲染视口及缓冲区的 5~7 个月份
- 前后无限滚动模式默认开启（`infinite` 默认为 `true`），配合`infiniteYears`设置单向前溯与后延的年份跨度（默认 10，即向前 10 年、向后 10 年，共 20 年）。若只想展示固定月份范围，可将`infinite`设为`false`
- 仅在个别端出现占位异常时，可将`virtualize`设为`false`回退为全量渲染（此时 12 个月会渲染约 441 个日期格子）

```html
<script setup lang="ts">
    import { ref } from 'vue';
    const show = ref(false);

    const handleConfirm = (v: (string | number)[]) => {
        uni.showToast({
            title: '确定选择：' + v.join(' '),
            icon: 'none',
        });
    };
</script>
<template>
    <ste-button @click="show = true">前后无限滚动</ste-button>
    <ste-popup v-model:show="show" position="bottom" height="60vh">
        <div style="padding-bottom: 20px; height: 100%; box-sizing: border-box">
            <!-- 开启无限滚动，向前可滚动 10 年，向后可滚动 10 年 -->
            <ste-calendar infinite :infiniteYears="10" @confirm="handleConfirm" />
        </div>
    </ste-popup>
</template>
```

## 超大年份跨度渲染

- 当需要显式指定极大的时间跨度（例如从 1970 年到 2070 年，跨越 100 年）时，组件自动应用滑动窗口虚拟化渲染，流畅无卡顿

```html
<template>
    <ste-calendar view-start="1970-01-01" view-end="2070-12-31" defaultDate="2026-10-01" />
</template>
```


## 自定义组件

- 属性`weekendColor`用于设置周末日期颜色
- 属性`monthCount`用于设置渲染的月数
- 属性`signs`用于设置标记的日期

```html
<script setup lang="ts">
    import { ref, reactive } from 'vue';
    import type { SignType } from 'stellar-ui-plus/components/ste-calendar/date';
    import utils from 'stellar-ui-plus/utils/utils';
    const defaultDate = ref(utils.dayjs().format('YYYY-MM'));
    const signs = reactive<{ [key: string]: SignType }>({
        // 标记今天
        [utils.dayjs().format('YYYY-MM-DD')]: [
            { content: 'XXXXX', className: 'test-signs' },
            { content: 'XXXXX', className: 'test-signs' },
            { content: 'XXXXX', className: 'test-signs' },
        ],
        // 标记明天
        [utils.dayjs(Date.now() + 1000 * 60 * 60 * 24).format('YYYY-MM-DD')]: [
            { content: 'XXXXX', style: { color: '#666', background: '#f5f5f5' } },
            { content: 'XXXXX', style: { color: '#666', background: '#f5f5f5' } },
        ],
    });
</script>
<template>
    <ste-select mode="month" v-model="defaultDate" width="200" options-width="420" border-color="transparency">
        <template v-slot:icon>
            <ste-icon code="&#xe699;"></ste-icon>
        </template>
    </ste-select>

    <ste-calendar :infinite="false" @select="handleConfirm" weekendColor="#999" color="#09f" :signs="signs" :defaultDate="defaultDate" :monthCount="1" :showConfirm="false" :showTitle="false" />
</template>
```

---$

<!-- props -->

---$
{{xuyajun}}
