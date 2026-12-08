<script setup>
import { useI18n } from 'vue-i18n';
import { readError } from '@/composables/readError';

definePageMeta({ layout: 'plain' });
const { t } = useI18n();
useSeoMeta({ title: () => t('meta.loginTitle'), robots: 'noindex, nofollow' });
const { loggedIn, fetch } = useUserSession();
if (!loggedIn.value) await fetch();
if (loggedIn.value) await navigateTo('/');
const { ok, fail } = useFeedback();
const password = ref('');
const error = ref('');
const pending = ref(false);

async function submit() {
    error.value = '';
    pending.value = true;
    try {
        await $fetch('/api/auth/login', { method: 'POST', body: { password: password.value } });
        await fetch();
        ok('toast.signedIn');
        await navigateTo('/');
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
    <div class="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-16">
        <p class="font-display inline-flex items-center gap-3 text-4xl font-semibold text-highlighted">
            <UIcon name="i-ph-bell-ringing" class="size-10 text-primary" />
            {{ t('meta.title') }}
        </p>
        <p class="mt-3 text-sm text-muted">
            {{ t('login.intro') }}
        </p>
        <form class="mt-8 space-y-4" @submit.prevent="submit">
            <UFormField :label="t('login.password')" required>
                <UInput v-model="password" type="password" icon="i-ph-lock" autocomplete="current-password" class="w-full" />
            </UFormField>
            <p v-if="error" class="text-sm font-bold text-error" role="alert">
                {{ error }}
            </p>
            <UButton type="submit" icon="i-ph-sign-in" :loading="pending">
                {{ t('login.submit') }}
            </UButton>
        </form>
    </div>
</template>
