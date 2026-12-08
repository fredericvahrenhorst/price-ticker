export default defineEventHandler(async(event) => {
    const product = await loadProduct(objectId(event));
    if (!product.active) throw createError({ statusCode: 400, statusMessage: t('errors.paused') });
    await Source.updateMany(
        { productId: product._id, active: true },
        { $set: { nextCheckAt: new Date(), checking: false } },
    );
    return { ok: true };
});
