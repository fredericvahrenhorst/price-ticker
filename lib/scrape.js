import * as cheerio from 'cheerio';
import { withPage } from './browser.js';
import { browserlessToken, fetchBrowserlessHtml } from './browserless.js';
import { parsePriceCents } from './price.js';
import { buildSelector, readSpec } from './selector.js';
import { imageFromHtml } from './image.js';
import { assertPublicHttpUrl } from './ssrf.js';

const HTTP_TIMEOUT_MS = 20_000;
const MAX_BYTES = 2_000_000;
const USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export async function scrapeSource(source) {
    const started = Date.now();
    const selector = buildSelector(source);
    const spec = readSpec(source);
    const mode = source.mode || 'auto';
    try {
        await assertPublicHttpUrl(source.url);
    } catch (error) {
        return finish(started, 'http', error.code || 'ssrf');
    }
    const local = await scrapeLocal(source.url, selector, spec, mode);
    const result = local.status === 'ok' || !browserlessToken()
        ? local
        : await scrapeBrowserless(source.url, selector, spec);
    return { ...result, durationMs: Date.now() - started };
}

async function scrapeLocal(url, selector, spec, mode) {
    if (mode !== 'browser') {
        const httpResult = await scrapeHttp(url, selector, spec);
        if (httpResult.status === 'ok' || mode === 'http') return httpResult;
    }
    let browserResult = await scrapeBrowser(url, selector, spec);
    if (browserResult.error === 'blocked') {
        const visible = await scrapeBrowser(url, selector, spec, { headless: false });
        if (visible.error !== 'browser') browserResult = visible;
    }
    return browserResult;
}

async function scrapeHttp(url, selector, spec) {
    try {
        const html = await readHtml(url);
        if (html.blocked) {
            return {
                status: 'error', error: 'blocked', raw: '', priceCents: null, imageUrl: '', modeUsed: 'http'
            };
        }
        return readFromHtml(html.body, selector, spec, 'http', url);
    } catch (error) {
        return {
            status: 'error', error: error.code || 'network', raw: '', priceCents: null, imageUrl: '', modeUsed: 'http'
        };
    }
}

async function readHtml(startUrl) {
    let current = startUrl;
    for (let hop = 0; hop < 5; hop += 1) {
        await assertPublicHttpUrl(current);
        const response = await fetch(current, {
            redirect: 'manual',
            signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
            headers: {
                'user-agent': USER_AGENT,
                accept: 'text/html,application/xhtml+xml',
                'accept-language': 'de-DE,de;q=0.9,en;q=0.8',
            },
        });
        const redirect = [301, 302, 303, 307, 308].includes(response.status);
        if (redirect) {
            const location = response.headers.get('location');
            if (!location) return { blocked: false, body: '' };
            current = new URL(location, current).href;
        } else if (response.status === 403 || response.status === 503) {
            return { blocked: true, body: '' };
        } else if (!response.ok) {
            return { blocked: false, body: '' };
        } else {
            const body = await readLimited(response);
            if (isChallenge(body)) return { blocked: true, body };
            return { blocked: false, body };
        }
    }
    return { blocked: true, body: '' };
}

async function readLimited(response) {
    const reader = response.body?.getReader();
    if (!reader) return '';
    const chunks = [];
    let size = 0;
    while (size < MAX_BYTES) {
        const step = await reader.read();
        if (step.done) break;
        size += step.value.byteLength;
        chunks.push(step.value);
    }
    await reader.cancel().catch(() => {});
    return new TextDecoder().decode(Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))));
}

function readFromHtml(html, selector, spec, modeUsed, pageUrl) {
    const imageUrl = imageFromHtml(html, pageUrl);
    let $;
    try {
        $ = cheerio.load(html);
    } catch {
        return {
            status: 'error', error: 'selector', raw: '', priceCents: null, imageUrl, modeUsed
        };
    }
    const node = $(selector).first();
    if (!node.length) {
        return {
            status: 'error', error: 'selector', raw: '', priceCents: null, imageUrl, modeUsed
        };
    }
    const raw = spec.kind === 'attribute' ? String(node.attr(spec.name) || '') : node.text();
    return { ...priceResult(raw, modeUsed), imageUrl };
}

async function scrapeBrowserless(url, selector, spec) {
    try {
        const remote = await fetchBrowserlessHtml(url, selector);
        if (isChallenge(remote.html)) {
            return {
                status: 'error', error: 'blocked', raw: '', priceCents: null, imageUrl: '', modeUsed: 'browserless',
            };
        }
        return readFromHtml(remote.html, selector, spec, 'browserless', remote.pageUrl);
    } catch (error) {
        return {
            status: 'error',
            error: error.code || 'network',
            raw: '',
            priceCents: null,
            imageUrl: '',
            modeUsed: 'browserless',
        };
    }
}

async function scrapeBrowser(url, selector, spec, options = {}) {
    try {
        return await withPage(async(page) => {
            await page.route('**/*', async(route) => {
                const request = route.request();
                if (request.resourceType() === 'document' && request.url().startsWith('http')) {
                    try {
                        await assertPublicHttpUrl(request.url());
                    } catch {
                        await route.abort();
                        return;
                    }
                }
                await route.continue();
            });
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
            if (challengeTitle(await page.title())) {
                await page.waitForFunction(
                    () => !document.title.includes('Just a moment') && !document.title.includes('Nur einen Moment'),
                    { timeout: 20_000 },
                ).catch(() => {});
            }
            const title = await page.title();
            const html = await page.content();
            const pageUrl = page.url();
            if (challengeTitle(title) || isChallenge(html)) {
                return {
                    status: 'error', error: 'blocked', raw: '', priceCents: null, imageUrl: '', modeUsed: 'browser'
                };
            }
            await assertPublicHttpUrl(pageUrl);
            const imageUrl = imageFromHtml(html, pageUrl);
            const locator = page.locator(selector).first();
            const found = await locator.waitFor({ state: 'attached', timeout: 8_000 }).then(() => true).catch(() => false);
            if (!found) {
                return {
                    status: 'error', error: 'selector', raw: '', priceCents: null, imageUrl, modeUsed: 'browser'
                };
            }
            const raw = spec.kind === 'attribute'
                ? await locator.getAttribute(spec.name)
                : await locator.innerText();
            return { ...priceResult(raw || '', 'browser'), imageUrl };
        }, options);
    } catch (error) {
        const message = String(error?.message || '');
        if (message.includes('Timeout')) {
            return {
                status: 'error', error: 'timeout', raw: '', priceCents: null, modeUsed: 'browser'
            };
        }
        return {
            status: 'error', error: 'browser', raw: '', priceCents: null, modeUsed: 'browser'
        };
    }
}

function priceResult(raw, modeUsed) {
    const text = String(raw || '').replace(/\s+/g, ' ').trim();
    const priceCents = parsePriceCents(text);
    if (priceCents == null) {
        return {
            status: 'error', error: 'price', raw: text.slice(0, 200), priceCents: null, modeUsed
        };
    }
    return {
        status: 'ok', error: '', raw: text.slice(0, 200), priceCents, modeUsed
    };
}

function finish(started, modeUsed, error) {
    return {
        status: 'error', error, raw: '', priceCents: null, imageUrl: '', modeUsed, durationMs: Date.now() - started,
    };
}

function challengeTitle(title) {
    const value = String(title || '');
    return value.includes('Just a moment') || value.includes('Nur einen Moment');
}

function isChallenge(body) {
    const sample = String(body || '').slice(0, 4000);
    return sample.includes('Just a moment')
        || sample.includes('Nur einen Moment')
        || sample.includes('challenge-platform')
        || sample.includes('cf-challenge')
        || sample.includes('Sorry, this page is not available');
}
