export default defineEventHandler(async() => {
    await ensureDb();
    const products = await Product.find().sort({ name: 1 });
    const ids = products.map((item) => item._id);
    const sources = await Source.find({ productId: { $in: ids } });
    return products.map((product) => {
        const own = sources.filter((item) => String(item.productId) === String(product._id));
        return serializeProduct(product, own);
    });
});
