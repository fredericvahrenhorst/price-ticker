<script setup>
const props = defineProps({
    values: { type: Array, default: () => [] },
});
const points = computed(() => {
    const values = props.values.filter((value) => value != null);
    if (values.length < 2) return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values.map((value, index) => {
        const x = (index / (values.length - 1)) * 120;
        const y = 28 - ((value - min) / span) * 24;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
});
</script>

<template>
    <svg v-if="points" viewBox="0 0 120 32" class="h-8 w-28" aria-hidden="true">
        <polyline :points="points" fill="none" stroke="currentColor" stroke-width="2" class="text-primary" />
    </svg>
</template>
