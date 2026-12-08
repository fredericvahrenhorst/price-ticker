export default defineEventHandler(async(event) => {
    const source = await loadSource(objectId(event));
    await Check.deleteMany({ sourceId: source._id });
    await Source.deleteOne({ _id: source._id });
    await refreshCheapest(source.productId);
    return { ok: true };
});
