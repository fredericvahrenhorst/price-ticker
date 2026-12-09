import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchZenrowsHtml } from './zenrows.js';

const originalFetch = globalThis.fetch;
const originalKey = process.env.ZENROWS_API_KEY;

test('asks ZenRows for rendered HTML and keeps a public final URL', async() => {
    process.env.ZENROWS_API_KEY = 'test-key';
    let called = 0;
    globalThis.fetch = async(url) => {
        called += 1;
        const target = new URL(url);
        assert.equal(target.origin + target.pathname, 'https://api.zenrows.com/v1/');
        assert.equal(target.searchParams.get('apikey'), 'test-key');
        assert.equal(target.searchParams.get('mode'), 'auto');
        assert.equal(target.searchParams.get('proxy_country'), 'de');
        assert.equal(target.searchParams.get('url'), 'https://example.com/item');
        assert.equal(target.searchParams.get('js_render'), null);
        return new Response('<html><span class="price">999 €</span></html>', {
            status: 200,
            headers: { 'zr-final-url': 'https://example.com/item' },
        });
    };
    try {
        const result = await fetchZenrowsHtml('https://example.com/item');
        assert.equal(called, 1);
        assert.equal(result.pageUrl, 'https://example.com/item');
        assert.equal(result.html.includes('999 €'), true);
    } finally {
        restore();
    }
});

test('rejects a private address before calling ZenRows', async() => {
    process.env.ZENROWS_API_KEY = 'test-key';
    globalThis.fetch = async() => {
        throw new Error('fetch should not run');
    };
    try {
        await assert.rejects(
            () => fetchZenrowsHtml('http://127.0.0.1/secret'),
            (error) => error.code === 'ssrf' && error.message === 'ssrf',
        );
    } finally {
        restore();
    }
});

test('rejects a ZenRows redirect onto a private address', async() => {
    process.env.ZENROWS_API_KEY = 'test-key';
    globalThis.fetch = async() => new Response('<html><span class="price">1 €</span></html>', {
        status: 200,
        headers: { 'zr-final-url': 'http://169.254.169.254/latest' },
    });
    try {
        await assert.rejects(
            () => fetchZenrowsHtml('https://example.com/item'),
            (error) => error.code === 'ssrf',
        );
    } finally {
        restore();
    }
});

test('treats an unsolved target as blocked', async() => {
    process.env.ZENROWS_API_KEY = 'test-key';
    globalThis.fetch = async() => new Response(JSON.stringify({
        code: 'RESP001',
        title: 'The target could not be returned',
    }), { status: 422 });
    try {
        await assert.rejects(
            () => fetchZenrowsHtml('https://example.com/item'),
            (error) => error.code === 'blocked' && !String(error.message).includes('test-key'),
        );
    } finally {
        restore();
    }
});

test('does not call ZenRows without a key', async() => {
    delete process.env.ZENROWS_API_KEY;
    globalThis.fetch = async() => {
        throw new Error('fetch should not run');
    };
    try {
        await assert.rejects(
            () => fetchZenrowsHtml('https://example.com/item'),
            (error) => error.code === 'browser' && !String(error.message).includes('key'),
        );
    } finally {
        restore();
    }
});

function restore() {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.ZENROWS_API_KEY;
    else process.env.ZENROWS_API_KEY = originalKey;
}
