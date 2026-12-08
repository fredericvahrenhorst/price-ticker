export default defineNitroPlugin(async() => {
    try {
        await ensureDb();
    } catch (error) {
        console.error('[price-alarm] MongoDB connection failed', error);
    }
});
