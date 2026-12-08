import { parsePriceCents } from '#price-lib/price.js';
import { assertPublicHttpUrl, UrlRejected } from '#price-lib/ssrf.js';

export function targetCents(text) {
    if (!String(text || '').trim()) return null;
    const cents = parsePriceCents(text);
    if (cents == null) throw createError({ statusCode: 400, statusMessage: t('errors.badPrice') });
    return cents;
}

export async function assertSourceUrl(url) {
    try {
        await assertPublicHttpUrl(url);
    } catch (error) {
        const code = error instanceof UrlRejected ? error.code : 'ssrf';
        throw createError({
            statusCode: 400,
            statusMessage: t(code === 'network' ? 'errors.network' : 'errors.badUrl'),
        });
    }
}

export function assignProduct(product, body) {
    product.name = body.name;
    product.notes = body.notes || '';
    product.currency = body.currency;
    product.intervalMinutes = body.intervalMinutes;
    product.targetPriceCents = targetCents(body.targetPrice);
    product.notifyOnChange = body.notifyOnChange;
    product.active = body.active;
    if (product.targetPriceCents == null) product.alarmLatched = false;
}

export function assignSource(source, body) {
    source.label = body.label;
    source.url = body.url;
    source.match = body.match;
    source.selectorKey = body.selectorKey;
    source.selectorValue = body.match === 'attribute' ? body.selectorValue : '';
    source.read = body.read;
    source.readAttribute = body.read === 'attribute' ? body.readAttribute : '';
    source.mode = body.mode;
    source.intervalMinutes = body.intervalMinutes;
    source.currency = body.currency || null;
    source.active = body.active;
}
