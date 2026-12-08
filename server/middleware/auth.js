const OPEN = new Set([
    'POST /api/auth/login',
    'POST /api/auth/logout',
    'GET /api/auth/me',
]);

export default defineEventHandler(async(event) => {
    const path = getRequestURL(event).pathname;
    if (!path.startsWith('/api/')) return;
    if (OPEN.has(`${event.method.toUpperCase()} ${path}`)) return;
    if (path.startsWith('/api/_nuxt_icon/')) return;
    const session = await getUserSession(event);
    if (!session.user?.admin) {
        throw createError({ statusCode: 401, statusMessage: t('errors.unauthorized') });
    }
});
