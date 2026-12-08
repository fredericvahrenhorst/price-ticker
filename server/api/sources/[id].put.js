export default defineEventHandler(async(event) => {
    const source = await loadSource(objectId(event));
    const body = parseBody(sourceSchema, normalizeSource(await readBody(event)));
    await assertSourceUrl(body.url);
    assignSource(source, body);
    await source.save();
    await refreshCheapest(source.productId);
    return serializeSource(source);
});
