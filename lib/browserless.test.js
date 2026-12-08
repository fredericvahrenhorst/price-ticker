import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchBrowserlessHtml } from './browserless.js';

const originalFetch = globalThis.fetch;
const originalToken = process.env.BROWSERLESS_TOKEN;

test('asks Browserless for rendered HTML and keeps the final public URL', async() => {
    process.env.BROWSERLESS_TOKEN = 'test-token';
    let called = 0;
    globalThis.fetch = async(url, options) => {
        called += 1;
        const target = new URL(url);
        assert.equal(target.origin + target.pathname, 'https://production-sfo.browserless.io/smart-scrape');
        assert.equal(target.searchParams.get('token'), 'test-token');
        assert.equal(options.method, 'POST');
        assert.deepEqual(JSON.parse(options.body), {
            url: 'https://example.com/item',
            formats: ['html'],
            actions: [{ type: 'wait', selector: 'span.price', timeout: 30000 }],
        });
        return new Response(JSON.stringify({
            ok: true,
            content: '<html><span class="price">999 €</span></html>',
            metadata: { sourceURL: 'https://example.com/item' },
        }), { status: 200, headers: { 'content-type': 'application/json' } });
    };
    try {
        const result = await fetchBrowserlessHtml('https://example.com/item', 'span.price');
        assert.equal(called, 1);
        assert.equal(result.pageUrl, 'https://example.com/item');
        assert.equal(result.html.includes('999 €'), true);
    } finally {
        restore();
    }
});

test('rejects a private address before calling Browserless', async() => {
    process.env.BROWSERLESS_TOKEN = 'test-token';
    globalThis.fetch = async() => {
        throw new Error('fetch should not run');
    };
    try {
        await assert.rejects(
            () => fetchBrowserlessHtml('http://127.0.0.1/secret'),
            (error) => error.code === 'ssrf' && error.message === 'ssrf',
        );
    } finally {
        restore();
    }
});

test('rejects a Browserless redirect onto a private address', async() => {
    process.env.BROWSERLESS_TOKEN = 'test-token';
    globalThis.fetch = async() => new Response(JSON.stringify({
        ok: true,
        content: '<html><span class="price">1 €</span></html>',
        metadata: { sourceURL: 'http://169.254.169.254/latest' },
    }), { status: 200 });
    try {
        await assert.rejects(
            () => fetchBrowserlessHtml('https://example.com/item'),
            (error) => error.code === 'ssrf',
        );
    } finally {
        restore();
    }
});

test('treats a missed selector wait as a selector error and a captcha as blocked', async() => {
    process.env.BROWSERLESS_TOKEN = 'test-token';
    const replies = [
        { ok: false, content: '', message: 'Timed out waiting for selector span.price' },
        { ok: false, content: null, message: 'Captcha was detected but could not be solved' },
    ];
    globalThis.fetch = async() => new Response(JSON.stringify(replies.shift()), { status: 200 });
    try {
        await assert.rejects(
            () => fetchBrowserlessHtml('https://example.com/item', 'span.price'),
            (error) => error.code === 'selector',
        );
        await assert.rejects(
            () => fetchBrowserlessHtml('https://example.com/item', 'span.price'),
            (error) => error.code === 'blocked',
        );
    } finally {
        restore();
    }
});

test('does not call Browserless without a token', async() => {
    delete process.env.BROWSERLESS_TOKEN;
    globalThis.fetch = async() => {
        throw new Error('fetch should not run');
    };
    try {
        await assert.rejects(
            () => fetchBrowserlessHtml('https://example.com/item'),
            (error) => error.code === 'browser' && !String(error.message).includes('token'),
        );
    } finally {
        restore();
    }
});

function restore() {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.BROWSERLESS_TOKEN;
    else process.env.BROWSERLESS_TOKEN = originalToken;
}
