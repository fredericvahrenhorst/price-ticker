export default defineEventHandler(async(event) => {
    await ensureDb();
    const body = parseBody(productSchema, await readBody(event));
    const product = new Product();
    assignProduct(product, body);
    await product.save();
    return serializeProduct(product, []);
});
