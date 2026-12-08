export default defineEventHandler(async(event) => {
    const product = await loadProduct(objectId(event));
    const query = getQuery(event);
    const limit = Math.min(200, Math.max(1, Number(query.limit) || 50));
    const checks = await Check.find({ productId: product._id }).sort({ checkedAt: -1 }).limit(limit);
    return checks.map(serializeCheck);
});
