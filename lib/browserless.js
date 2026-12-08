import { assertPublicHttpUrl } from './ssrf.js';

const ENDPOINT = 'https://production-sfo.browserless.io/smart-scrape';
const TIMEOUT_MS = 120_000;

export function browserlessToken() {
    return String(process.env.BROWSERLESS_TOKEN || '').trim();
}

export async function fetchBrowserlessHtml(pageUrl) {
    const token = browserlessToken();
    if (!token) throw failure('browser');
    await assertPublicHttpUrl(pageUrl);
    const endpoint = new URL(ENDPOINT);
    endpoint.searchParams.set('timeout', String(TIMEOUT_MS));
    endpoint.searchParams.set('token', token);
    let response;
    try {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ url: pageUrl, formats: ['html'] }),
            signal: AbortSignal.timeout(TIMEOUT_MS + 15_000),
        });
    } catch (error) {
        const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
        throw failure(timedOut ? 'timeout' : 'network');
    }
    let payload = null;
    try {
        payload = JSON.parse(await response.text());
    } catch {
        throw failure('network');
    }
    const html = String(payload?.content || '');
    if (!response.ok || payload?.ok === false || !html) {
        const blocked = response.status === 403 || response.status === 503;
        throw failure(blocked ? 'blocked' : 'network');
    }
    const reported = String(payload?.metadata?.sourceURL || pageUrl);
    await assertPublicHttpUrl(reported);
    return { html, pageUrl: reported };
}

function failure(code) {
    const error = new Error(code);
    error.code = code;
    return error;
}
