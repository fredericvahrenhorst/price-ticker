export default defineEventHandler(async(event) => {
    const product = await loadProduct(objectId(event));
    const body = parseBody(productSchema, await readBody(event));
    assignProduct(product, body);
    await product.save();
    const fresh = await refreshCheapest(product._id);
    const sources = await sourcesFor(product._id);
    return serializeProduct(fresh, sources);
});
