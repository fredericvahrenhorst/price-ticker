export default defineEventHandler(async() => {
    await ensureDb();
    const settings = await getSettings();
    const config = useRuntimeConfig();
    const mail = mailConfigFrom(process.env, {
        smtpHost: config.smtpHost,
        smtpPort: config.smtpPort,
        smtpUser: config.smtpUser,
        smtpPass: config.smtpPass,
        smtpFrom: config.smtpFrom,
        notificationEmail: config.notificationEmail,
    });
    return {
        maxMailsPerProductPerDay: settings.maxMailsPerProductPerDay,
        smtpConfigured: mailConfigured(mail),
    };
});
