export default defineEventHandler(async(event) => {
    const source = await loadSource(objectId(event));
    const product = await loadProduct(String(source.productId));
    if (!product.active || !source.active) {
        throw createError({ statusCode: 400, statusMessage: t('errors.paused') });
    }
    source.nextCheckAt = new Date();
    source.checking = false;
    await source.save();
    return { ok: true };
});
