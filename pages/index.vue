<script setup>
import { useI18n } from 'vue-i18n';
import { readError } from '@/composables/readError';
import useProductsStore from '@/stores/products';

const { t } = useI18n();
const { money, when } = useFormat();
const store = useProductsStore();
const requestFetch = useRequestFetch();
const filterIcons = {
    all: 'i-ph-squares-four',
    active: 'i-ph-check',
    alarm: 'i-ph-trend-down',
    error: 'i-ph-warning',
};
const { ok, fail } = useFeedback();
const creating = ref(false);
const pending = ref(false);
const error = ref('');
useSeoMeta({ title: () => t('meta.overview'), robots: 'noindex, nofollow' });

await store.load(requestFetch).catch((cause) => {
    error.value = readError(cause).message;
});

function priceOf(item) {
    if (item.cheapestPriceCents == null) return t('overview.noPrice');
    return money(item.cheapestPriceCents, item.currency);
}

async function create(body) {
    error.value = '';
    pending.value = true;
    try {
        await requestFetch('/api/products', { method: 'POST', body });
        creating.value = false;
        ok('toast.productCreated');
        await store.load(requestFetch);
    } catch (cause) {
        const { message } = readError(cause);
        error.value = message;
        fail(message);
    } finally {
        pending.value = false;
    }
}
</script>

<template>
    <div>
        <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
                <h1 class="text-2xl font-bold text-highlighted">
                    {{ t('overview.title') }}
                </h1>
                <p class="mt-2 max-w-xl text-sm text-muted">
                    {{ t('overview.intro') }}
                </p>
            </div>
            <UButton v-if="!creating" icon="i-ph-plus" @click="creating = true">
                {{ t('overview.add') }}
            </UButton>
        </div>
        <div class="mt-4 flex flex-wrap gap-2">
            <UButton
                v-for="key in ['all', 'active', 'alarm', 'error']"
                :key="key"
                size="sm"
                :color="store.filter === key ? 'primary' : 'neutral'"
                :variant="store.filter === key ? 'solid' : 'ghost'"
                :icon="filterIcons[key]"
                @click="store.filter = key"
            >
                {{ t(`overview.filters.${key}`) }}
            </UButton>
        </div>
        <section v-if="creating" class="mt-6 rounded-lg border border-default bg-elevated p-4 shadow-sm">
            <ProductForm :submit-label="t('product.create')" :pending="pending" @submit="create" />
            <UButton class="mt-3" color="neutral" variant="ghost" icon="i-ph-x" @click="creating = false">
                {{ t('overview.cancel') }}
            </UButton>
        </section>
        <p v-if="error" class="mt-4 text-sm font-bold text-error" role="alert">
            {{ error }}
        </p>
        <p v-if="store.loaded && !store.items.length" class="mt-8 text-sm text-muted">
            {{ t('overview.empty') }}
        </p>
        <p v-else-if="store.loaded && !store.visible.length" class="mt-8 text-sm text-muted">
            {{ t('overview.noMatch') }}
        </p>
        <ul class="mt-6 grid gap-3">
            <li v-for="item in store.visible" :key="item.id">
                <NuxtLink :to="`/products/${item.id}`" class="block rounded-lg border border-default bg-elevated p-4 hover:border-primary">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <img
                                v-if="item.imageUrl && item.imageUrl.startsWith('https://')"
                                :src="item.imageUrl"
                                :alt="item.name"
                                class="size-12 rounded-md border border-default bg-default object-contain"
                                referrerpolicy="no-referrer"
                            >
                            <h2 class="text-lg font-bold text-highlighted">
                                {{ item.name }}
                            </h2>
                        </div>
                        <p class="text-lg font-semibold tabular-nums text-highlighted">
                            {{ priceOf(item) }}
                        </p>
                    </div>
                    <p class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                        <span class="inline-flex items-center gap-1">
                            <UIcon name="i-ph-globe" class="size-4" />
                            {{ t('overview.sources', { count: item.sourceCount }) }}
                        </span>
                        <span v-if="!item.active" class="inline-flex items-center gap-1">
                            <UIcon name="i-ph-pause" class="size-4" />
                            {{ t('product.paused') }}
                        </span>
                        <span v-else-if="item.alarmed" class="inline-flex items-center gap-1 text-primary">
                            <UIcon name="i-ph-trend-down" class="size-4" />
                            {{ t('product.below') }}
                        </span>
                        <span v-if="item.hasError" class="inline-flex items-center gap-1 text-error">
                            <UIcon name="i-ph-warning-circle" class="size-4" />
                            {{ t('status.error') }}
                        </span>
                    </p>
                    <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-dimmed">
                        <span class="inline-flex items-center gap-1">
                            <UIcon name="i-ph-clock" class="size-4" />
                            {{ t('overview.last') }}: {{ when(item.lastCheckedAt) }}
                        </span>
                        <span class="inline-flex items-center gap-1">
                            <UIcon name="i-ph-arrows-clockwise" class="size-4" />
                            {{ t('overview.next') }}: {{ when(item.nextCheckAt) }}
                        </span>
                    </p>
                </NuxtLink>
            </li>
        </ul>
    </div>
</template>
