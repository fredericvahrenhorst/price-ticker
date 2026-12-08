import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePriceCents } from './price.js';

test('parses shop price texts', () => {
    assert.equal(parsePriceCents('1.299,00 €'), 129900);
    assert.equal(parsePriceCents('€ 12.99'), 1299);
    assert.equal(parsePriceCents('1,299.00'), 129900);
    assert.equal(parsePriceCents('999 €'), 99900);
    assert.equal(parsePriceCents('12,99'), 1299);
    assert.equal(parsePriceCents('ab 19,99'), 1999);
    assert.equal(parsePriceCents('from 19.99'), 1999);
    assert.equal(parsePriceCents('1039,99\u00a0€'), 103999);
});

test('rejects empty and non numeric text', () => {
    assert.equal(parsePriceCents(''), null);
    assert.equal(parsePriceCents('nicht verfügbar'), null);
    assert.equal(parsePriceCents(null), null);
});
