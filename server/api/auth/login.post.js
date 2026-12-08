export default defineEventHandler(async(event) => {
    assertRateLimit(`login:${getRequestIP(event) || 'unknown'}`);
    const body = parseBody(loginSchema, await readBody(event));
    if (!passwordsMatch(body.password, adminPassword())) {
        throw createError({ statusCode: 401, statusMessage: t('errors.loginFailed') });
    }
    await setUserSession(event, { user: { admin: true } });
    return { ok: true };
});
