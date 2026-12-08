<script setup>
import { useI18n } from 'vue-i18n';
import { readError } from '@/composables/readError';

const { t } = useI18n();
const { ok, fail } = useFeedback();
const { loggedIn, fetch: fetchSession, clear } = useUserSession();
onMounted(() => {
    fetchSession();
});
async function logout() {
    try {
        await $fetch('/api/auth/logout', { method: 'POST' });
        await clear();
        ok('toast.signedOut');
        await navigateTo('/login');
    } catch (cause) {
        fail(readError(cause).message);
    }
}
</script>

<template>
    <div class="min-h-screen bg-default font-sans text-default">
        <header class="border-b border-default bg-elevated/80 backdrop-blur">
            <div class="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                    <NuxtLink
                        to="/"
                        class="inline-flex items-center gap-2 text-highlighted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                    >
                        <UIcon name="i-ph-bell-ringing" class="size-7 text-primary" />
                        <span class="font-display text-2xl font-semibold leading-none">
                            {{ t('meta.title') }}
                        </span>
                    </NuxtLink>
                    <p class="mt-2 max-w-md text-sm text-muted">
                        {{ t('nav.tagline') }}
                    </p>
                </div>
                <nav v-if="loggedIn" class="flex flex-wrap items-center gap-1">
                    <UButton to="/" color="neutral" variant="ghost" icon="i-ph-squares-four">
                        {{ t('nav.overview') }}
                    </UButton>
                    <UButton to="/settings" color="neutral" variant="ghost" icon="i-ph-gear">
                        {{ t('nav.settings') }}
                    </UButton>
                    <UButton color="neutral" variant="ghost" icon="i-ph-sign-out" @click="logout">
                        {{ t('nav.logout') }}
                    </UButton>
                </nav>
            </div>
        </header>
        <main class="mx-auto max-w-5xl px-4 py-6 sm:px-6">
            <slot />
        </main>
    </div>
</template>
