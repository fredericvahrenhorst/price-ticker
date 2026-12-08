export function normalizeSource(body) {
    const value = body && typeof body === 'object' ? { ...body } : {};
    if (value.intervalMinutes === '' || value.intervalMinutes === undefined) value.intervalMinutes = null;
    if (value.currency === undefined || value.currency === null) value.currency = '';
    return value;
}
