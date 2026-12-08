const CURRENCY = /€|£|\$|EUR|USD|GBP|CHF/gi;
const SPACE = /[\u00a0\u202f\u2009\s]/g;

export function parsePriceCents(raw) {
    if (raw == null) return null;
    const cleaned = String(raw).replace(CURRENCY, ' ');
    const match = cleaned.match(/-?\d[\d\u00a0\u202f\u2009\s.,]*/);
    if (!match) return null;
    const numeric = normalizeNumber(match[0].replace(SPACE, ''));
    if (numeric == null) return null;
    const value = Number(numeric);
    if (!Number.isFinite(value) || value < 0 || value > 10_000_000) return null;
    return Math.round(value * 100);
}

function normalizeNumber(token) {
    const hasComma = token.includes(',');
    const hasDot = token.includes('.');
    if (hasComma && hasDot) {
        if (token.lastIndexOf(',') > token.lastIndexOf('.')) {
            return token.replace(/\./g, '').replace(',', '.');
        }
        return token.replace(/,/g, '');
    }
    if (hasComma) return splitSeparator(token, ',');
    if (hasDot) return splitSeparator(token, '.');
    return token;
}

function splitSeparator(token, separator) {
    const parts = token.split(separator);
    if (parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2) {
        return `${parts[0].replace(/\D/g, '')}.${parts[1]}`;
    }
    if (parts.slice(1).every((part) => part.length === 3)) return parts.join('');
    return null;
}
