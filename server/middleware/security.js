export default defineEventHandler((event) => {
    setHeader(event, 'Content-Security-Policy', "frame-ancestors 'none'");
    setHeader(event, 'X-Frame-Options', 'DENY');
    setHeader(event, 'X-Content-Type-Options', 'nosniff');
    setHeader(event, 'Referrer-Policy', 'strict-origin-when-cross-origin');
    setHeader(event, 'Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    const method = event.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return;
    if (!getRequestURL(event).pathname.startsWith('/api/')) return;
    const origin = getHeader(event, 'origin');
    if (!origin) return;
    let originHost = '';
    try {
        originHost = new URL(origin).host;
    } catch {
        throw createError({ statusCode: 403, statusMessage: t('errors.badOrigin') });
    }
    if (originHost !== getRequestURL(event).host) {
        throw createError({ statusCode: 403, statusMessage: t('errors.rejected') });
    }
});
