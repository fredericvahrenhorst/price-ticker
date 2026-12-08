<script setup>
import { axisMarks, rangeStart } from '#price-lib/axis.js';
import { berlinMidnight } from '#price-lib/day.js';

const props = defineProps({
    series: { type: Array, default: () => [] },
    rangeDays: { type: Number, default: 90 },
    currency: { type: String, default: 'EUR' },
    emptyLabel: { type: String, default: '' },
});

const { money } = useFormat();
const dateLang = useRuntimeConfig().public.lang === 'en' ? 'en-GB' : 'de-DE';
const width = 640;
const height = 220;
const pad = {
    left: 72, right: 16, top: 16, bottom: 28
};
const tip = ref(null);

const domain = computed(() => {
    const end = Date.now();
    const start = rangeStart(props.rangeDays, new Date(end));
    return { start, end: Math.max(end, start + 60 * 60 * 1000) };
});

const visible = computed(() => props.series
    .map((item) => ({
        ...item,
        points: item.points.filter((point) => {
            const time = timeOf(point.at);
            return time >= domain.value.start && time <= domain.value.end;
        }),
    }))
    .filter((item) => item.points.length));

const bounds = computed(() => {
    const values = visible.value.flatMap((item) => item.points.map((point) => point.priceCents));
    if (!values.length) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    return {
        min,
        max: max === min ? min + 100 : max,
        start: domain.value.start,
        end: domain.value.end,
    };
});

const guides = computed(() => {
    if (!bounds.value) return [];
    return [bounds.value.max, Math.round((bounds.value.max + bounds.value.min) / 2), bounds.value.min];
});

const marks = computed(() => {
    if (!bounds.value) return [];
    return axisMarks(bounds.value.start, bounds.value.end, 6);
});

function timeOf(at) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(at))) return berlinMidnight(new Date(`${at}T12:00:00Z`));
    return new Date(at).getTime();
}

function xOf(at) {
    const span = bounds.value.end - bounds.value.start;
    return pad.left + ((timeOf(at) - bounds.value.start) / span) * (width - pad.left - pad.right);
}

function xOfTime(time) {
    const span = bounds.value.end - bounds.value.start;
    return pad.left + ((time - bounds.value.start) / span) * (width - pad.left - pad.right);
}

function yOf(cents) {
    const span = bounds.value.max - bounds.value.min;
    return pad.top + (1 - (cents - bounds.value.min) / span) * (height - pad.top - pad.bottom);
}

function lineOf(points) {
    return points.map((point, index) => {
        const command = index === 0 ? 'M' : 'L';
        return `${command}${xOf(point.at).toFixed(1)},${yOf(point.priceCents).toFixed(1)}`;
    }).join(' ');
}

function anchor(x) {
    if (x < pad.left + 28) return 'start';
    if (x > width - pad.right - 28) return 'end';
    return 'middle';
}

function tickLabel(mark) {
    const options = mark.kind === 'time'
        ? { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }
        : { day: '2-digit', month: '2-digit', timeZone: 'Europe/Berlin' };
    return new Intl.DateTimeFormat(dateLang, options).format(mark.at);
}

function pointLabel(at) {
    if (String(at).includes('T')) {
        return new Intl.DateTimeFormat(dateLang, {
            hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin',
        }).format(new Date(at));
    }
    return new Intl.DateTimeFormat(dateLang, {
        day: '2-digit', month: '2-digit', timeZone: 'Europe/Berlin',
    }).format(new Date(`${at}T12:00:00Z`));
}

function move(event) {
    if (!bounds.value || !visible.value.length) {
        tip.value = null;
        return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const local = ((event.clientX - rect.left) / rect.width) * width;
    let nearest = null;
    for (const item of visible.value) {
        for (const point of item.points) {
            const distance = Math.abs(xOf(point.at) - local);
            if (!nearest || distance < nearest.distance) {
                nearest = { distance, item, point };
            }
        }
    }
    if (!nearest) {
        tip.value = null;
        return;
    }
    tip.value = {
        left: `${(xOf(nearest.point.at) / width) * 100}%`,
        label: nearest.item.label,
        price: money(nearest.point.priceCents, props.currency),
        day: pointLabel(nearest.point.at),
        color: nearest.item.color,
    };
}
</script>

<template>
    <div v-if="bounds" class="relative">
        <svg
            :viewBox="`0 0 ${width} ${height}`"
            class="h-56 w-full"
            role="img"
            @mousemove="move"
            @mouseleave="tip = null"
        >
            <line
                v-for="(cents, index) in guides"
                :key="index"
                :x1="pad.left"
                :x2="width - pad.right"
                :y1="yOf(cents)"
                :y2="yOf(cents)"
                class="text-muted"
                stroke="currentColor"
                stroke-width="1"
            />
            <text
                v-for="(cents, index) in guides"
                :key="`label-${index}`"
                :x="pad.left - 8"
                :y="yOf(cents) + 4"
                text-anchor="end"
                class="fill-current text-[11px] text-muted"
            >
                {{ money(cents, currency) }}
            </text>
            <line
                v-for="mark in marks"
                :key="`tick-${mark.at}`"
                :x1="xOfTime(mark.at)"
                :x2="xOfTime(mark.at)"
                :y1="height - pad.bottom"
                :y2="height - pad.bottom + 4"
                class="text-dimmed"
                stroke="currentColor"
                stroke-width="1"
            />
            <text
                v-for="mark in marks"
                :key="mark.at"
                :x="xOfTime(mark.at)"
                :y="height - 6"
                :text-anchor="anchor(xOfTime(mark.at))"
                class="fill-current text-[11px] text-dimmed"
            >
                {{ tickLabel(mark) }}
            </text>
            <path
                v-for="item in visible"
                :key="item.id"
                :d="lineOf(item.points)"
                fill="none"
                :stroke="item.color"
                stroke-width="2.5"
                stroke-linejoin="round"
                stroke-linecap="round"
            />
            <circle
                v-for="item in visible.filter((entry) => entry.points.length === 1)"
                :key="`${item.id}-dot`"
                :cx="xOf(item.points[0].at)"
                :cy="yOf(item.points[0].priceCents)"
                r="4"
                :fill="item.color"
            />
        </svg>
        <p
            v-if="tip"
            class="pointer-events-none absolute top-2 -translate-x-1/2 rounded-md border border-default bg-elevated px-2 py-1 text-xs text-highlighted shadow-sm"
            :style="{ left: tip.left }"
        >
            <span class="font-bold" :style="{ color: tip.color }">{{ tip.label }}</span>
            <span class="ml-2 tabular-nums">{{ tip.price }}</span>
            <span class="ml-2 text-muted">{{ tip.day }}</span>
        </p>
    </div>
    <p v-else class="mt-2 text-sm text-muted">
        {{ emptyLabel }}
    </p>
</template>
