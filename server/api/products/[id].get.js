import { dailyMinPoints, intradayPoints } from '#price-lib/history.js';

export default defineEventHandler(async(event) => {
    const product = await loadProduct(objectId(event));
    const sources = await sourcesFor(product._id);
    const since = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
    const [checks, history] = await Promise.all([
        Check.find({ productId: product._id }).sort({ checkedAt: -1 }).limit(40),
        Check.find({
            productId: product._id,
            status: 'ok',
            priceCents: { $ne: null },
            checkedAt: { $gte: since },
        }).select('sourceId priceCents checkedAt status').sort({ checkedAt: 1 }).limit(8000),
    ]);
    const settings = await getSettings();
    return {
        product: serializeProduct(product, sources),
        sources: sources.map(serializeSource),
        checks: checks.map(serializeCheck),
        points: dailyMinPoints(history),
        intraday: intradayPoints(history),
        mailLimit: settings.maxMailsPerProductPerDay,
    };
});
