export default defineEventHandler(async(event) => {
    const product = await loadProduct(objectId(event));
    const count = await Source.countDocuments({ productId: product._id });
    if (count >= 20) throw createError({ statusCode: 400, statusMessage: t('errors.sourceLimit') });
    const body = parseBody(sourceSchema, normalizeSource(await readBody(event)));
    await assertSourceUrl(body.url);
    const last = await Source.findOne({ productId: product._id }).sort({ sortOrder: -1 });
    const source = new Source({
        productId: product._id,
        sortOrder: (last?.sortOrder || 0) + 1,
        nextCheckAt: new Date(),
    });
    assignSource(source, body);
    await source.save();
    return serializeSource(source);
});
