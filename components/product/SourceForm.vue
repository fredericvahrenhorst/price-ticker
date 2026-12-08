<script setup>
import { useI18n } from 'vue-i18n';

const props = defineProps({
    initial: { type: Object, default: () => ({}) },
    submitLabel: { type: String, required: true },
    pending: { type: Boolean, default: false },
});
const emit = defineEmits(['submit']);
const { t } = useI18n();
const label = ref(props.initial.label || '');
const url = ref(props.initial.url || '');
const match = ref(props.initial.match || 'attribute');
const selectorKey = ref(props.initial.selectorKey || '');
const selectorValue = ref(props.initial.selectorValue || '');
const read = ref(props.initial.read || 'text');
const readAttribute = ref(props.initial.readAttribute || '');
const mode = ref(props.initial.mode || 'auto');
const intervalMinutes = ref(props.initial.intervalMinutes ?? '');
const currency = ref(props.initial.currency || '');
const active = ref(props.initial.active !== false);

const matchItems = computed(() => ['attribute', 'classContains', 'css'].map((value) => ({
    label: t(`source.matches.${value}`),
    value,
})));
const readItems = computed(() => ['text', 'attribute'].map((value) => ({
    label: t(`source.reads.${value}`),
    value,
})));
const modeItems = computed(() => ['auto', 'http', 'browser'].map((value) => ({
    label: t(`source.modes.${value}`),
    value,
})));

function submit() {
    emit('submit', {
        label: label.value,
        url: url.value,
        match: match.value,
        selectorKey: selectorKey.value,
        selectorValue: selectorValue.value,
        read: read.value,
        readAttribute: readAttribute.value,
        mode: mode.value,
        intervalMinutes: intervalMinutes.value === '' ? null : Number(intervalMinutes.value),
        currency: currency.value,
        active: active.value,
    });
}
</script>

<template>
    <form class="space-y-4" @submit.prevent="submit">
        <p class="text-sm text-muted">
            {{ t('source.help') }}
        </p>
        <UFormField :label="t('source.label')" required>
            <UInput v-model="label" class="w-full" maxlength="80" required />
        </UFormField>
        <UFormField :label="t('source.url')" required>
            <UInput v-model="url" class="w-full" type="url" required />
        </UFormField>
        <div class="grid gap-4 sm:grid-cols-2">
            <UFormField :label="t('source.match')">
                <USelect v-model="match" :items="matchItems" class="w-full" />
            </UFormField>
            <UFormField :label="t('source.mode')">
                <USelect v-model="mode" :items="modeItems" class="w-full" />
            </UFormField>
        </div>
        <UFormField :label="t('source.selectorKey')" required>
            <UInput v-model="selectorKey" class="w-full" required />
        </UFormField>
        <UFormField v-if="match === 'attribute'" :label="t('source.selectorValue')" required>
            <UInput v-model="selectorValue" class="w-full" required />
        </UFormField>
        <div class="grid gap-4 sm:grid-cols-2">
            <UFormField :label="t('source.read')">
                <USelect v-model="read" :items="readItems" class="w-full" />
            </UFormField>
            <UFormField v-if="read === 'attribute'" :label="t('source.readAttribute')" required>
                <UInput v-model="readAttribute" class="w-full" required />
            </UFormField>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
            <UFormField :label="t('source.interval')" :description="t('source.intervalHint')">
                <UInput v-model="intervalMinutes" type="number" min="15" max="10080" class="w-full" />
            </UFormField>
            <UFormField :label="t('source.currency')" :description="t('source.currencyHint')">
                <UInput v-model="currency" maxlength="3" class="w-full" />
            </UFormField>
        </div>
        <USwitch v-model="active" :label="t('source.active')" />
        <UButton type="submit" icon="i-ph-floppy-disk" :loading="pending">
            {{ submitLabel }}
        </UButton>
    </form>
</template>
