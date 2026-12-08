export function readError(error) {
    const source = error && typeof error === 'object' ? error : {};
    const body = source.data;
    const detailed = body?.message || source.message;
    const status = body?.statusMessage || source.statusMessage;
    const generic = /bad request|unauthorized|forbidden|not found|conflict|internal server/i;
    let fallback = 'Error';
    try {
        fallback = useNuxtApp().$i18n?.t('errors.failed') || fallback;
    } catch {
        fallback = 'Error';
    }
    return {
        message: detailed && !generic.test(detailed) ? detailed : (status || detailed || fallback),
    };
}
