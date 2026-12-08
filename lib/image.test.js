import assert from 'node:assert/strict';
import test from 'node:test';
import { imageFromHtml } from './image.js';

test('reads an absolute og:image', () => {
    const html = '<meta property="og:image" content="https://cdn.example/p.jpg">';
    assert.equal(imageFromHtml(html, 'https://shop.example/p'), 'https://cdn.example/p.jpg');
});

test('resolves a relative og:image against the page', () => {
    const html = '<meta property="og:image" content="/images/phone.jpg">';
    assert.equal(imageFromHtml(html, 'https://shop.example/p'), 'https://shop.example/images/phone.jpg');
});

test('ignores insecure and empty images', () => {
    assert.equal(imageFromHtml('<meta property="og:image" content="http://cdn.example/p.jpg">', 'https://shop.example/p'), '');
    assert.equal(imageFromHtml('<p>no image</p>', 'https://shop.example/p'), '');
});
