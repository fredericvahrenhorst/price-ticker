import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

const BLOCKED_NAMES = new Set(['localhost', 'localhost.localdomain', 'metadata.google.internal']);

export class UrlRejected extends Error {
    constructor(code) {
        super(code);
        this.code = code;
    }
}

export function isPrivateAddress(address) {
    const value = String(address || '').toLowerCase().replace(/^\[|\]$/g, '');
    const mapped = value.startsWith('::ffff:') ? value.slice(7) : value;
    if (mapped === '::1' || mapped === '0:0:0:0:0:0:0:1') return true;
    if (mapped.startsWith('fe80:') || mapped.startsWith('fc') || mapped.startsWith('fd')) return true;
    if (mapped.includes(':')) return false;
    const parts = mapped.split('.').map((part) => Number(part));
    if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
        return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
}

export async function assertPublicHttpUrl(input) {
    let url;
    try {
        url = new URL(input);
    } catch {
        throw new UrlRejected('ssrf');
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new UrlRejected('ssrf');
    if (url.username || url.password) throw new UrlRejected('ssrf');
    const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (!host || BLOCKED_NAMES.has(host) || host.endsWith('.local') || host.endsWith('.internal')) {
        throw new UrlRejected('ssrf');
    }
    if (isIP(host)) {
        if (isPrivateAddress(host)) throw new UrlRejected('ssrf');
        return url;
    }
    let records = [];
    try {
        records = await lookup(host, { all: true, verbatim: true });
    } catch {
        throw new UrlRejected('network');
    }
    if (!records.length || records.some((record) => isPrivateAddress(record.address))) {
        throw new UrlRejected('ssrf');
    }
    return url;
}
