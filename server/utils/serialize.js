import { berlinDay } from '#price-lib/day.js';

export function serializeSource(source) {
    return {
        id: String(source._id),
        productId: String(source.productId),
        label: source.label,
        url: source.url,
        match: source.match,
        selectorKey: source.selectorKey,
        selectorValue: source.selectorValue || '',
        read: source.read || 'text',
        readAttribute: source.readAttribute || '',
        mode: source.mode || 'auto',
        intervalMinutes: source.intervalMinutes ?? null,
        currency: source.currency || '',
        active: source.active !== false,
        sortOrder: source.sortOrder || 0,
        nextCheckAt: iso(source.nextCheckAt),
        checking: Boolean(source.checking),
        lastPriceCents: source.lastPriceCents ?? null,
        previousPriceCents: source.previousPriceCents ?? null,
        lastRaw: source.lastRaw || '',
        lastCheckedAt: iso(source.lastCheckedAt),
        lastStatus: source.lastStatus || '',
        lastError: source.lastError || '',
        lastModeUsed: source.lastModeUsed || '',
    };
}

export function serializeProduct(product, sources) {
    const activeSources = sources.filter((item) => item.active !== false);
    const next = activeSources
        .map((item) => item.nextCheckAt)
        .filter(Boolean)
        .sort((left, right) => new Date(left) - new Date(right))[0];
    const alarmed = product.targetPriceCents != null
        && product.cheapestPriceCents != null
        && product.cheapestPriceCents <= product.targetPriceCents;
    return {
        id: String(product._id),
        name: product.name,
        notes: product.notes || '',
        currency: product.currency || 'EUR',
        intervalMinutes: product.intervalMinutes,
        targetPriceCents: product.targetPriceCents ?? null,
        notifyOnChange: Boolean(product.notifyOnChange),
        active: product.active !== false,
        alarmLatched: Boolean(product.alarmLatched),
        alarmed,
        hasError: sources.some((item) => item.lastStatus === 'error'),
        sourceCount: sources.length,
        lastCheckedAt: iso(product.lastCheckedAt),
        cheapestPriceCents: product.cheapestPriceCents ?? null,
        cheapestSourceId: product.cheapestSourceId ? String(product.cheapestSourceId) : null,
        imageUrl: String(product.imageUrl || '').startsWith('https://') ? product.imageUrl : '',
        nextCheckAt: iso(next),
        mailCount: product.mailDay === berlinDay() ? (product.mailCount || 0) : 0,
    };
}

export function serializeCheck(check) {
    return {
        id: String(check._id),
        productId: String(check.productId),
        sourceId: String(check.sourceId),
        priceCents: check.priceCents ?? null,
        raw: check.raw || '',
        status: check.status,
        error: check.error || '',
        durationMs: check.durationMs || 0,
        modeUsed: check.modeUsed || '',
        checkedAt: iso(check.checkedAt),
    };
}

function iso(value) {
    if (!value) return null;
    return new Date(value).toISOString();
}
