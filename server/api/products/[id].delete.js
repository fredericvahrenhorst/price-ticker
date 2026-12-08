export default defineEventHandler(async(event) => {
    const id = objectId(event);
    await loadProduct(id);
    await Source.deleteMany({ productId: id });
    await Check.deleteMany({ productId: id });
    await Product.deleteOne({ _id: id });
    return { ok: true };
});
