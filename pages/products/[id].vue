<script setup>
import { useI18n } from 'vue-i18n';
import { readError } from '@/composables/readError';
import { cheapestByDay, cheapestOverTime } from '#price-lib/history.js';
import useProductsStore from '@/stores/products';

const SOURCE_COLORS = ['#1d4e89', '#2f6b4f', '#8a4b2f', '#6b3f73', '#3d6b6a'];

const { t } = useI18n();
const route = useRoute();
const store = useProductsStore();
const { money, when } = useFormat();
const { data, refresh, error: loadError } = await useFetch(() => `/api/products/${route.params.id}`, {
    key: () => `product-${route.params.id}`,
});
useSeoMeta({ title: () => data.value?.product?.name || t('meta.title'), robots: 'noindex, nofollow' });

const { ok, fail } = useFeedback();
const error = ref('');
const pending = ref(false);
const imageBroken = ref(false);
const rangeDays = ref(90);
const ranges = [
    { days: 1, label: 'chart.today' },
    { days: 7, label: 'chart.week' },
    { days: 30, label: 'chart.month' },
    { days: 90, label: 'chart.quarter' },
    { days: 180, label: 'chart.half' },
];
const selectedSources = ref([]);
const adding = ref(false);
const editingId = ref('');
const pollUntil = ref(0);
let timer = null;

const product = computed(() => data.value?.product || null);
const sources = computed(() => data.value?.sources || []);
const checks = computed(() => data.value?.checks || []);
const points = computed(() => data.value?.points || []);
const intraday = computed(() => data.value?.intraday || []);
const imageUrl = computed(() => {
    const value = product.value?.imageUrl || '';
    return value.startsWith('https://') && !imageBroken.value ? value : '';
});
const ranked = computed(() => [...sources.value].sort((left, right) => {
    const leftPrice = left.lastStatus === 'ok' && left.lastPriceCents != null ? left.lastPriceCents : Number.POSITIVE_INFINITY;
    const rightPrice = right.lastStatus === 'ok' && right.lastPriceCents != null ? right.lastPriceCents : Number.POSITIVE_INFINITY;
    if (leftPrice !== rightPrice) return leftPrice - rightPrice;
    return left.label.localeCompare(right.label);
}));
const chartSeries = computed(() => {
    const today = rangeDays.value === 1;
    const sourcePoints = today ? intraday.value : points.value;
    const series = [{
        id: 'cheapest',
        label: t('chart.cheapest'),
        color: '#9c4318',
        points: today ? cheapestOverTime(sourcePoints) : cheapestByDay(sourcePoints),
    }];
    selectedSources.value.forEach((id, index) => {
        series.push({
            id,
            label: sourceName.value[id] || id,
            color: SOURCE_COLORS[index % SOURCE_COLORS.length],
            points: sourcePoints.filter((point) => point.sourceId === id),
        });
    });
    return series;
});
const mailLimit = computed(() => data.value?.mailLimit ?? 1);
const sourceName = computed(() => Object.fromEntries(sources.value.map((item) => [item.id, item.label])));
const workerLate = computed(() => sources.value.some((source) => {
    if (!source.active || source.checking || !source.nextCheckAt) return false;
    return Date.now() - new Date(source.nextCheckAt).getTime() > 2 * 60 * 1000;
}));
const loadMessage = computed(() => (loadError.value ? readError(loadError.value).message : ''));
const cheapestLabel = computed(() => {
    if (!product.value || product.value.cheapestPriceCents == null) return t('overview.noPrice');
    return money(product.value.cheapestPriceCents, product.value.currency);
});
const priceLabel = computed(() => {
    if (!product.value || product.value.cheapestPriceCents == null) return cheapestLabel.value;
    return t('product.from', { price: cheapestLabel.value });
});
const tabs = computed(() => [
    {
        label: t('product.view'), icon: 'i-ph-eye', slot: 'view', value: 'view'
    },
    {
        label: t('product.edit'), icon: 'i-ph-pencil-simple', slot: 'edit', value: 'edit'
    },
]);

function scrapeMessage(code) {
    if (!code) return '';
    const key = `errors.scrape.${code}`;
    const text = t(key);
    return text === key ? code : text;
}

function currencyOf(source) {
    return source.currency || product.value?.currency || 'EUR';
}

function otherCurrency(source) {
    return currencyOf(source) !== (product.value?.currency || 'EUR');
}

function sourcePrice(source) {
    if (source.lastPriceCents == null) return t('overview.noPrice');
    return money(source.lastPriceCents, currencyOf(source));
}

function delta(source) {
    if (source.lastPriceCents == null || source.previousPriceCents == null) return '';
    const diff = source.lastPriceCents - source.previousPriceCents;
    if (!diff) return '';
    const sign = diff > 0 ? '+' : '−';
    return `${sign}${money(Math.abs(diff), currencyOf(source))}`;
}

function spark(sourceId) {
    return checks.value
        .filter((check) => check.sourceId === sourceId && check.priceCents != null)
        .slice(0, 20)
        .reverse()
        .map((check) => check.priceCents);
}

function startPoll() {
    pollUntil.value = Date.now() + 120000;
    clearInterval(timer);
    timer = setInterval(async() => {
        if (Date.now() > pollUntil.value) {
            clearInterval(timer);
            return;
        }
        await refresh();
    }, 3000);
}

onBeforeUnmount(() => clearInterval(timer));

async function run(action, options = {}) {
    error.value = '';
    pending.value = true;
    try {
        await action();
        if (options.refresh !== false) {
            await refresh();
            await store.load().catch(() => {});
        }
    } catch (cause) {
        const { message } = readError(cause);
        error.value = message;
        fail(message);
    } finally {
        pending.value = false;
    }
}

function saveProduct(body) {
    return run(async() => {
        await $fetch(`/api/products/${route.params.id}`, { method: 'PUT', body });
        ok('toast.productSaved');
    });
}

function removeProduct() {
    if (!window.confirm(t('product.confirmDelete'))) return;
    run(async() => {
        await $fetch(`/api/products/${route.params.id}`, { method: 'DELETE' });
        ok('toast.productDeleted');
        await navigateTo('/');
    }, { refresh: false });
}

function checkProduct() {
    run(async() => {
        await $fetch(`/api/products/${route.params.id}/check`, { method: 'POST' });
        ok('toast.productQueued');
        startPoll();
    });
}

function addSource(body) {
    return run(async() => {
        await $fetch(`/api/products/${route.params.id}/sources`, { method: 'POST', body });
        adding.value = false;
        ok('toast.sourceCreated');
    });
}

function saveSource(source, body) {
    return run(async() => {
        await $fetch(`/api/sources/${source.id}`, { method: 'PUT', body });
        editingId.value = '';
        ok('toast.sourceSaved');
    });
}

function removeSource(source) {
    if (!window.confirm(t('source.confirmDelete'))) return;
    run(async() => {
        await $fetch(`/api/sources/${source.id}`, { method: 'DELETE' });
        ok('toast.sourceDeleted');
    });
}

function toggleSource(id) {
    const current = selectedSources.value;
    selectedSources.value = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
}

function checkSource(source) {
    run(async() => {
        await $fetch(`/api/sources/${source.id}/check`, { method: 'POST' });
        ok('toast.sourceQueued');
        startPoll();
    });
}
</script>

<template>
    <div v-if="product">
        <NuxtLink to="/" class="inline-flex items-center gap-1 text-sm font-bold text-primary underline-offset-4 hover:underline">
            <UIcon name="i-ph-arrow-left" class="size-4" />
            {{ t('nav.overview') }}
        </NuxtLink>
        <div class="mt-3 flex flex-wrap items-start justify-between gap-4">
            <div class="flex items-start gap-4">
                <img
                    v-if="imageUrl"
                    :src="imageUrl"
                    :alt="product.name"
                    class="size-28 shrink-0 rounded-lg border border-default bg-elevated object-contain sm:size-36"
                    referrerpolicy="no-referrer"
                    @error="imageBroken = true"
                >
                <div>
                    <h1 class="text-2xl font-bold text-highlighted">
                        {{ product.name }}
                    </h1>
                    <p class="mt-2 text-xl font-semibold tabular-nums text-highlighted">
                        {{ priceLabel }}
                    </p>
                    <p class="mt-1 text-sm text-muted">
                        {{ t('product.offers', { count: sources.length }) }}
                    </p>
                    <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                        <span v-if="product.targetPriceCents == null" class="inline-flex items-center gap-1">
                            <UIcon name="i-ph-minus" class="size-4" />
                            {{ t('product.noTarget') }}
                        </span>
                        <span v-else-if="product.alarmed" class="inline-flex items-center gap-1 text-primary">
                            <UIcon name="i-ph-trend-down" class="size-4" />
                            {{ t('product.below') }}
                        </span>
                        <span v-else-if="product.cheapestPriceCents != null" class="inline-flex items-center gap-1">
                            <UIcon name="i-ph-trend-up" class="size-4" />
                            {{ t('product.above') }}
                        </span>
                        <span v-if="!product.active" class="inline-flex items-center gap-1">
                            <UIcon name="i-ph-pause" class="size-4" />
                            {{ t('product.paused') }}
                        </span>
                    </p>
                    <p class="mt-1 inline-flex items-center gap-1 text-sm text-dimmed">
                        <UIcon name="i-ph-envelope" class="size-4" />
                        {{ t('product.mails', { count: product.mailCount, limit: mailLimit }) }}
                    </p>
                </div>
            </div>
            <UButton icon="i-ph-arrows-clockwise" :disabled="!product.active" :loading="pending" @click="checkProduct">
                {{ t('product.check') }}
            </UButton>
        </div>
        <p v-if="workerLate" class="mt-4 inline-flex items-center gap-1 text-sm font-bold text-warning">
            <UIcon name="i-ph-warning" class="size-4" />
            {{ t('worker.late') }}
        </p>
        <p v-if="error || loadError" class="mt-4 inline-flex items-center gap-1 text-sm font-bold text-error" role="alert">
            <UIcon name="i-ph-warning-circle" class="size-4" />
            {{ error || loadMessage }}
        </p>

        <UTabs :items="tabs" default-value="view" :unmount-on-hide="false" class="mt-6" color="primary">
            <template #view>
                <section class="rounded-lg border border-default bg-elevated p-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <h2 class="inline-flex items-center gap-2 text-lg font-bold text-highlighted">
                            <UIcon name="i-ph-trend-up" class="size-5 text-primary" />
                            {{ t('chart.title') }}
                        </h2>
                        <div class="flex flex-wrap gap-1">
                            <UButton
                                v-for="item in ranges"
                                :key="item.days"
                                size="sm"
                                :color="rangeDays === item.days ? 'primary' : 'neutral'"
                                :variant="rangeDays === item.days ? 'solid' : 'ghost'"
                                @click="rangeDays = item.days"
                            >
                                {{ t(item.label) }}
                            </UButton>
                        </div>
                    </div>
                    <p class="mt-1 text-sm text-muted">
                        {{ t(rangeDays === 1 ? 'chart.hintToday' : 'chart.hint') }}
                    </p>
                    <div class="mt-3 flex flex-wrap gap-2">
                        <UButton size="xs" color="primary" variant="soft" icon="i-ph-trend-down">
                            {{ t('chart.cheapest') }}
                        </UButton>
                        <UButton
                            v-for="(source, index) in sources"
                            :key="source.id"
                            size="xs"
                            :color="selectedSources.includes(source.id) ? 'primary' : 'neutral'"
                            :variant="selectedSources.includes(source.id) ? 'soft' : 'ghost'"
                            @click="toggleSource(source.id)"
                        >
                            <span class="mr-1 inline-block size-2 rounded-full" :style="{ background: SOURCE_COLORS[index % SOURCE_COLORS.length] }" />
                            {{ source.label }}
                        </UButton>
                    </div>
                    <ProductPriceChart
                        class="mt-2"
                        :series="chartSeries"
                        :range-days="rangeDays"
                        :currency="product.currency"
                        :empty-label="t('chart.empty')"
                    />
                </section>

                <section class="mt-8">
                    <h2 class="inline-flex items-center gap-2 text-lg font-bold text-highlighted">
                        <UIcon name="i-ph-globe" class="size-5 text-primary" />
                        {{ t('source.title') }}
                    </h2>
                    <p v-if="!sources.length" class="mt-4 text-sm text-muted">
                        {{ t('source.empty') }}
                    </p>
                    <ul class="mt-4 grid gap-3">
                        <li v-for="source in ranked" :key="source.id" class="rounded-lg border border-default bg-elevated p-4" :class="source.id === product.cheapestSourceId ? 'border-primary' : ''">
                            <div class="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p v-if="source.id === product.cheapestSourceId" class="text-xs font-bold text-primary">
                                        {{ t('source.cheapest') }}
                                    </p>
                                    <h3 class="font-bold text-highlighted">
                                        {{ source.label }}
                                    </h3>
                                    <p class="mt-1 max-w-xl truncate text-sm text-muted">
                                        {{ source.url }}
                                    </p>
                                </div>
                                <div class="text-right">
                                    <p class="font-semibold tabular-nums text-highlighted">
                                        {{ sourcePrice(source) }}
                                    </p>
                                    <p v-if="delta(source)" class="text-sm tabular-nums text-muted">
                                        {{ t('source.delta') }}: {{ delta(source) }}
                                    </p>
                                    <ProductPriceSparkline :values="spark(source.id)" class="ml-auto text-primary" />
                                </div>
                            </div>
                            <p class="mt-2 inline-flex flex-wrap items-center gap-x-2 text-sm text-dimmed">
                                <UIcon name="i-ph-clock" class="size-4" />
                                <span>
                                    {{ source.mode }} · {{ source.lastModeUsed || '–' }}
                                    · {{ t('source.next') }}: {{ when(source.nextCheckAt) }}
                                </span>
                                <span v-if="!source.active" class="inline-flex items-center gap-1">
                                    <UIcon name="i-ph-pause" class="size-4" />
                                    {{ t('product.paused') }}
                                </span>
                                <span v-if="source.checking">· …</span>
                            </p>
                            <p v-if="otherCurrency(source)" class="mt-1 inline-flex items-center gap-1 text-sm text-warning">
                                <UIcon name="i-ph-warning" class="size-4" />
                                {{ t('product.otherCurrency') }}
                            </p>
                            <p v-if="source.lastError" class="mt-1 inline-flex items-center gap-1 text-sm font-bold text-error">
                                <UIcon name="i-ph-warning-circle" class="size-4" />
                                {{ scrapeMessage(source.lastError) }}
                            </p>
                            <p v-if="source.lastRaw" class="mt-1 text-sm text-muted">
                                {{ t('source.raw') }}: {{ source.lastRaw }}
                            </p>
                            <div class="mt-3 flex flex-wrap gap-2">
                                <UButton
                                    size="sm"
                                    color="neutral"
                                    variant="outline"
                                    icon="i-ph-arrows-clockwise"
                                    :disabled="!product.active || !source.active"
                                    @click="checkSource(source)"
                                >
                                    {{ t('source.check') }}
                                </UButton>
                                <UButton
                                    size="sm"
                                    color="neutral"
                                    variant="ghost"
                                    icon="i-ph-arrow-up-right"
                                    :to="source.url"
                                    target="_blank"
                                >
                                    {{ t('source.visit') }}
                                </UButton>
                            </div>
                        </li>
                    </ul>
                </section>

                <section class="mt-8">
                    <h2 class="inline-flex items-center gap-2 text-lg font-bold text-highlighted">
                        <UIcon name="i-ph-clock-counter-clockwise" class="size-5 text-primary" />
                        {{ t('history.title') }}
                    </h2>
                    <p v-if="!checks.length" class="mt-3 text-sm text-muted">
                        {{ t('history.empty') }}
                    </p>
                    <div v-else class="mt-3 overflow-x-auto rounded-lg border border-default bg-elevated">
                        <table class="min-w-full text-left text-sm">
                            <thead class="border-b border-default text-muted">
                                <tr>
                                    <th class="px-3 py-2 font-bold">{{ t('history.when') }}</th>
                                    <th class="px-3 py-2 font-bold">{{ t('history.source') }}</th>
                                    <th class="px-3 py-2 font-bold">{{ t('history.price') }}</th>
                                    <th class="px-3 py-2 font-bold">{{ t('history.status') }}</th>
                                    <th class="px-3 py-2 font-bold">{{ t('history.mode') }}</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="check in checks" :key="check.id" class="border-b border-default last:border-0">
                                    <td class="px-3 py-2">{{ when(check.checkedAt) }}</td>
                                    <td class="px-3 py-2">{{ sourceName[check.sourceId] || '–' }}</td>
                                    <td class="px-3 py-2 tabular-nums">{{ check.priceCents == null ? '–' : money(check.priceCents, product.currency) }}</td>
                                    <td class="px-3 py-2">
                                        <span class="inline-flex items-center gap-1">
                                            <UIcon :name="check.status === 'ok' ? 'i-ph-check' : 'i-ph-warning-circle'" class="size-4" :class="check.status === 'ok' ? 'text-primary' : 'text-error'" />
                                            {{ check.status === 'ok' ? t('status.ok') : scrapeMessage(check.error) }}
                                        </span>
                                    </td>
                                    <td class="px-3 py-2">{{ check.modeUsed || '–' }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>
            </template>

            <template #edit>
                <section class="rounded-lg border border-default bg-elevated p-4">
                    <ProductForm
                        :initial="product"
                        :submit-label="t('product.save')"
                        :pending="pending"
                        @submit="saveProduct"
                    />
                    <UButton class="mt-4" color="error" variant="ghost" icon="i-ph-trash" @click="removeProduct">
                        {{ t('product.delete') }}
                    </UButton>
                </section>

                <section class="mt-8">
                    <div class="flex items-center justify-between gap-3">
                        <h2 class="inline-flex items-center gap-2 text-lg font-bold text-highlighted">
                            <UIcon name="i-ph-globe" class="size-5 text-primary" />
                            {{ t('source.title') }}
                        </h2>
                        <UButton v-if="!adding" size="sm" icon="i-ph-plus" @click="adding = true">
                            {{ t('source.add') }}
                        </UButton>
                    </div>
                    <div v-if="adding" class="mt-4 rounded-lg border border-default bg-elevated p-4">
                        <ProductSourceForm :submit-label="t('source.create')" :pending="pending" @submit="addSource" />
                        <UButton class="mt-3" color="neutral" variant="ghost" icon="i-ph-x" @click="adding = false">
                            {{ t('source.close') }}
                        </UButton>
                    </div>
                    <p v-if="!sources.length" class="mt-4 text-sm text-muted">
                        {{ t('source.empty') }}
                    </p>
                    <ul class="mt-4 grid gap-3">
                        <li v-for="source in sources" :key="`edit-${source.id}`" class="rounded-lg border border-default bg-elevated p-4">
                            <div class="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h3 class="font-bold text-highlighted">
                                        {{ source.label }}
                                    </h3>
                                    <p class="mt-1 max-w-xl truncate text-sm text-muted">
                                        {{ source.url }}
                                    </p>
                                </div>
                                <p class="font-semibold tabular-nums text-highlighted">
                                    {{ sourcePrice(source) }}
                                </p>
                            </div>
                            <div class="mt-3 flex flex-wrap gap-2">
                                <UButton
                                    size="sm"
                                    color="neutral"
                                    variant="outline"
                                    :icon="editingId === source.id ? 'i-ph-x' : 'i-ph-pencil-simple'"
                                    @click="editingId = editingId === source.id ? '' : source.id"
                                >
                                    {{ editingId === source.id ? t('source.close') : t('source.edit') }}
                                </UButton>
                                <UButton
                                    size="sm"
                                    color="error"
                                    variant="ghost"
                                    icon="i-ph-trash"
                                    @click="removeSource(source)"
                                >
                                    {{ t('source.delete') }}
                                </UButton>
                            </div>
                            <div v-if="editingId === source.id" class="mt-4 border-t border-default pt-4">
                                <ProductSourceForm
                                    :initial="source"
                                    :submit-label="t('source.save')"
                                    :pending="pending"
                                    @submit="saveSource(source, $event)"
                                />
                            </div>
                        </li>
                    </ul>
                </section>
            </template>
        </UTabs>
    </div>
</template>
