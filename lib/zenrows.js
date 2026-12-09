import { assertPublicHttpUrl } from './ssrf.js';

const ENDPOINT = 'https://api.zenrows.com/v1/';
const TIMEOUT_MS = 180_000;

export function zenrowsKey() {
    return String(process.env.ZENROWS_API_KEY || '').trim();
}

export async function fetchZenrowsHtml(pageUrl) {
    const key = zenrowsKey();
    if (!key) throw failure('browser');
    await assertPublicHttpUrl(pageUrl);
    const params = new URLSearchParams({
        apikey: key,
        url: pageUrl,
        mode: 'auto',
        proxy_country: 'de',
    });
    let response;
    try {
        response = await fetch(`${ENDPOINT}?${params}`, {
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch (error) {
        const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
        throw failure(timedOut ? 'timeout' : 'network');
    }
    const text = await response.text();
    if (!response.ok) throw failure(failureCode(response.status, text));
    const reported = response.headers.get('zr-final-url') || pageUrl;
    await assertPublicHttpUrl(reported);
    return { html: text, pageUrl: reported };
}

function failureCode(status, text) {
    const message = String(text || '').toLowerCase();
    const blocked = status === 403
        || status === 503
        || message.includes('resp001')
        || message.includes('captcha')
        || message.includes('cloudflare');
    return blocked ? 'blocked' : 'network';
}

function failure(code) {
    const error = new Error(code);
    error.code = code;
    return error;
}
