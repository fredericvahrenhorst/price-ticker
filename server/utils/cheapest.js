export async function refreshCheapest(productId) {
    const product = await Product.findById(productId);
    if (!product) return null;
    const currency = product.currency || 'EUR';
    const sources = await Source.find({ productId, active: true, lastStatus: 'ok' });
    const priced = sources
        .filter((item) => (item.currency || currency) === currency && item.lastPriceCents != null)
        .sort((left, right) => left.lastPriceCents - right.lastPriceCents);
    const cheapest = priced[0] || null;
    product.cheapestPriceCents = cheapest ? cheapest.lastPriceCents : null;
    product.cheapestSourceId = cheapest ? cheapest._id : null;
    const below = product.targetPriceCents != null && cheapest && cheapest.lastPriceCents <= product.targetPriceCents;
    if (!below) product.alarmLatched = false;
    await product.save();
    return product;
}
