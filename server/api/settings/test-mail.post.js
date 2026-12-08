export default defineEventHandler(async() => {
    await ensureDb();
    const config = useRuntimeConfig();
    const mail = mailConfigFrom(process.env, {
        smtpHost: config.smtpHost,
        smtpPort: config.smtpPort,
        smtpUser: config.smtpUser,
        smtpPass: config.smtpPass,
        smtpFrom: config.smtpFrom,
        notificationEmail: config.notificationEmail,
    });
    if (!mailConfigured(mail)) throw createError({ statusCode: 400, statusMessage: t('errors.smtpMissing') });
    try {
        await sendMail(mail, {
            subject: t('mail.testSubject'),
            text: t('mail.testBody'),
        });
    } catch {
        throw createError({ statusCode: 502, statusMessage: t('errors.smtpFailed') });
    }
    console.log('[price-alarm] test mail sent');
    return { ok: true };
});
