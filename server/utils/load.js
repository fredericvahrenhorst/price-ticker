export async function loadProduct(id) {
    await ensureDb();
    const product = await Product.findById(id);
    if (!product) throw createError({ statusCode: 404, statusMessage: t('errors.notFound') });
    return product;
}

export async function loadSource(id) {
    await ensureDb();
    const source = await Source.findById(id);
    if (!source) throw createError({ statusCode: 404, statusMessage: t('errors.notFound') });
    return source;
}

export async function sourcesFor(productId) {
    return Source.find({ productId }).sort({ sortOrder: 1, label: 1 });
}
