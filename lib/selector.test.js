import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSelector, readSpec } from './selector.js';

test('builds an attribute selector', () => {
    assert.equal(buildSelector({
        match: 'attribute',
        selectorKey: 'data-cy',
        selectorValue: 'product-price-container',
    }), '[data-cy="product-price-container"]');
});

test('builds a stable class fragment', () => {
    assert.equal(buildSelector({
        match: 'classContains',
        selectorKey: 'ModelPrice-',
    }), '[class*="ModelPrice-"]');
});

test('keeps a raw css selector', () => {
    assert.equal(buildSelector({ match: 'css', selectorKey: '.price' }), '.price');
});

test('reads text or a named attribute', () => {
    assert.deepEqual(readSpec({ read: 'text' }), { kind: 'text' });
    assert.deepEqual(readSpec({ read: 'attribute', readAttribute: 'content' }), { kind: 'attribute', name: 'content' });
});
