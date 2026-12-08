<script setup>
import { useI18n } from 'vue-i18n';

const props = defineProps({
    initial: { type: Object, default: () => ({}) },
    submitLabel: { type: String, required: true },
    pending: { type: Boolean, default: false },
});
const emit = defineEmits(['submit']);
const { t } = useI18n();
const { priceInput } = useFormat();
const name = ref(props.initial.name || '');
const notes = ref(props.initial.notes || '');
const currency = ref(props.initial.currency || 'EUR');
const intervalMinutes = ref(props.initial.intervalMinutes || 360);
const targetPrice = ref(props.initial.targetPriceCents == null ? '' : priceInput(props.initial.targetPriceCents));
const notifyOnChange = ref(Boolean(props.initial.notifyOnChange));
const active = ref(props.initial.active !== false);

function submit() {
    emit('submit', {
        name: name.value,
        notes: notes.value,
        currency: currency.value,
        intervalMinutes: Number(intervalMinutes.value),
        targetPrice: targetPrice.value,
        notifyOnChange: notifyOnChange.value,
        active: active.value,
    });
}
</script>

<template>
    <form class="space-y-4" @submit.prevent="submit">
        <UFormField :label="t('product.name')" required>
            <UInput v-model="name" class="w-full" maxlength="120" required />
        </UFormField>
        <UFormField :label="t('product.notes')">
            <UTextarea v-model="notes" class="w-full" :rows="3" />
        </UFormField>
        <div class="grid gap-4 sm:grid-cols-2">
            <UFormField :label="t('product.currency')">
                <UInput v-model="currency" class="w-full" maxlength="3" />
            </UFormField>
            <UFormField :label="t('product.interval')" :description="t('product.intervalHint')">
                <UInput v-model="intervalMinutes" type="number" min="15" max="10080" class="w-full" required />
            </UFormField>
        </div>
        <UFormField :label="t('product.target')" :description="t('product.targetHint')">
            <UInput v-model="targetPrice" class="w-full" />
        </UFormField>
        <USwitch v-model="notifyOnChange" :label="t('product.notifyOnChange')" />
        <USwitch v-model="active" :label="t('product.active')" />
        <UButton type="submit" icon="i-ph-floppy-disk" :loading="pending">
            {{ submitLabel }}
        </UButton>
    </form>
</template>
