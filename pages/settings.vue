<script setup>
import { useI18n } from 'vue-i18n';
import { readError } from '@/composables/readError';

const { t } = useI18n();
useSeoMeta({ title: () => t('settings.title'), robots: 'noindex, nofollow' });
const { data, refresh } = await useFetch('/api/settings', { key: 'settings' });
const { ok, fail } = useFeedback();
const limit = ref(1);
const error = ref('');
const pending = ref(false);
const testing = ref(false);
watch(data, (value) => {
    limit.value = value?.maxMailsPerProductPerDay ?? 1;
}, { immediate: true });
const smtpLabel = computed(() => (data.value?.smtpConfigured ? t('settings.smtpOn') : t('settings.smtpOff')));

async function save() {
    error.value = '';
    pending.value = true;
    try {
        await $fetch('/api/settings', { method: 'PUT', body: { maxMailsPerProductPerDay: Number(limit.value) } });
        ok('toast.settingsSaved');
        await refresh();
    } catch (cause) {
        const { message } = readError(cause);
        error.value = message;
        fail(message);
    } finally {
        pending.value = false;
    }
}

async function testMail() {
    error.value = '';
    testing.value = true;
    try {
        await $fetch('/api/settings/test-mail', { method: 'POST' });
        ok('toast.mailSent');
    } catch (cause) {
        const { message } = readError(cause);
        error.value = message;
        fail(message);
    } finally {
        testing.value = false;
    }
}
</script>

<template>
    <div class="max-w-xl">
        <h1 class="text-2xl font-bold text-highlighted">
            {{ t('settings.title') }}
        </h1>
        <p class="mt-2 text-sm text-muted">
            {{ t('settings.intro') }}
        </p>
        <form class="mt-8 space-y-4" @submit.prevent="save">
            <UFormField :label="t('settings.mailLimit')" :description="t('settings.mailHint')">
                <UInput v-model="limit" type="number" min="0" max="24" class="w-full" required />
            </UFormField>
            <UButton type="submit" icon="i-ph-floppy-disk" :loading="pending">
                {{ t('settings.save') }}
            </UButton>
        </form>
        <section class="mt-8 space-y-3">
            <p class="inline-flex items-center gap-1 text-sm text-default">
                <UIcon :name="data?.smtpConfigured ? 'i-ph-check-circle' : 'i-ph-envelope-simple'" class="size-4" :class="data?.smtpConfigured ? 'text-primary' : 'text-muted'" />
                {{ smtpLabel }}
            </p>
            <UButton
                color="neutral"
                variant="outline"
                icon="i-ph-paper-plane-tilt"
                :loading="testing"
                :disabled="!data?.smtpConfigured"
                @click="testMail"
            >
                {{ t('settings.test') }}
            </UButton>
        </section>
        <p v-if="error" class="mt-4 text-sm font-bold text-error" role="alert">
            {{ error }}
        </p>
    </div>
</template>
