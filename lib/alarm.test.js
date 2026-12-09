import assert from 'node:assert/strict';
import test from 'node:test';
import { targetReached } from './alarm.js';

test('a mail is due only when the cheapest price reaches the target', () => {
    assert.equal(targetReached(95000, 95000), true);
    assert.equal(targetReached(95000, 94999), true);
    assert.equal(targetReached(95000, 100900), false);
    assert.equal(targetReached(95000, 102799), false);
    assert.equal(targetReached(null, 100), false);
    assert.equal(targetReached(95000, null), false);
});
