import { useI18n } from 'vue-i18n';

export function useFeedback() {
    const toast = useToast();
    const { t } = useI18n();

    function ok(key) {
        toast.add({
            title: t(`${key}.title`),
            description: t(`${key}.text`),
            color: 'success',
            icon: 'i-ph-check-circle',
        });
    }

    function fail(message) {
        const title = t('errors.failed');
        toast.add({
            title,
            description: message && message !== title ? message : undefined,
            color: 'error',
            icon: 'i-ph-warning-circle',
        });
    }

    return { ok, fail };
}
