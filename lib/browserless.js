import { assertPublicHttpUrl } from './ssrf.js';

const ENDPOINT = 'https://production-sfo.browserless.io/smart-scrape';
const TIMEOUT_MS = 120_000;
const SELECTOR_WAIT_MS = 30_000;

export function browserlessToken() {
    return String(process.env.BROWSERLESS_TOKEN || '').trim();
}

export async function fetchBrowserlessHtml(pageUrl, selector) {
    const token = browserlessToken();
    if (!token) throw failure('browser');
    await assertPublicHttpUrl(pageUrl);
    const endpoint = new URL(ENDPOINT);
    endpoint.searchParams.set('timeout', String(TIMEOUT_MS));
    endpoint.searchParams.set('token', token);
    const body = { url: pageUrl, formats: ['html'] };
    const waitFor = String(selector || '').trim();
    if (waitFor) {
        body.actions = [{ type: 'wait', selector: waitFor, timeout: SELECTOR_WAIT_MS }];
    }
    let response;
    try {
        response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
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
    if (!response.ok) {
        const blocked = response.status === 403 || response.status === 503;
        throw failure(blocked ? 'blocked' : 'network');
    }
    if (payload?.ok === false || !html) throw failure(blockedPayload(payload) ? 'blocked' : 'selector');
    const reported = String(payload?.metadata?.sourceURL || pageUrl);
    await assertPublicHttpUrl(reported);
    return { html, pageUrl: reported };
}

function blockedPayload(payload) {
    const message = String(payload?.message || '').toLowerCase();
    return message.includes('captcha') || message.includes('cloudflare') || message.includes('blocked');
}

function failure(code) {
    const error = new Error(code);
    error.code = code;
    return error;
}
