export default defineEventHandler(async(event) => {
    await ensureDb();
    const body = parseBody(settingsSchema, await readBody(event));
    const settings = await getSettings();
    settings.maxMailsPerProductPerDay = body.maxMailsPerProductPerDay;
    await settings.save();
    return { maxMailsPerProductPerDay: settings.maxMailsPerProductPerDay };
});
