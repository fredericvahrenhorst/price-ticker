import assert from 'node:assert/strict';
import test from 'node:test';
import {
    cheapestByDay, cheapestOverTime, dailyMinPoints, intradayPoints,
} from './history.js';

test('keeps the lowest price of a source per Berlin day', () => {
    const points = dailyMinPoints([
        {
            sourceId: 'a', priceCents: 1200, status: 'ok', checkedAt: '2026-12-08T08:00:00Z',
        },
        {
            sourceId: 'a', priceCents: 900, status: 'ok', checkedAt: '2026-12-08T18:00:00Z',
        },
        {
            sourceId: 'b', priceCents: 800, status: 'ok', checkedAt: '2026-12-08T18:00:00Z',
        },
        {
            sourceId: 'a', priceCents: null, status: 'error', checkedAt: '2026-12-08T19:00:00Z',
        },
    ]);
    assert.deepEqual(points, [
        { sourceId: 'a', at: '2026-12-08', priceCents: 900 },
        { sourceId: 'b', at: '2026-12-08', priceCents: 800 },
    ]);
});

test('intraday points keep every successful check from the Berlin day', () => {
    const now = new Date('2026-12-08T11:16:00Z');
    const points = intradayPoints([
        {
            sourceId: 'a', priceCents: 1200, status: 'ok', checkedAt: '2026-12-08T08:00:00Z',
        },
        {
            sourceId: 'a', priceCents: 900, status: 'ok', checkedAt: '2026-12-08T10:00:00Z',
        },
        {
            sourceId: 'b', priceCents: 800, status: 'ok', checkedAt: '2026-12-07T23:30:00Z',
        },
        {
            sourceId: 'a', priceCents: null, status: 'error', checkedAt: '2026-12-08T10:30:00Z',
        },
    ], now);
    assert.deepEqual(points.map((point) => point.priceCents), [800, 1200, 900]);
});

test('cheapest line follows the lowest known price through the day', () => {
    const line = cheapestOverTime([
        { sourceId: 'a', at: '2026-12-08T08:00:00.000Z', priceCents: 1200 },
        { sourceId: 'b', at: '2026-12-08T09:00:00.000Z', priceCents: 900 },
        { sourceId: 'a', at: '2026-12-08T10:00:00.000Z', priceCents: 1100 },
    ]);
    assert.deepEqual(line.map((point) => point.priceCents), [1200, 900]);
});

test('cheapest line uses the lowest provider each day', () => {
    const line = cheapestByDay([
        { sourceId: 'a', at: '2026-12-07', priceCents: 1000 },
        { sourceId: 'b', at: '2026-12-07', priceCents: 900 },
        { sourceId: 'a', at: '2026-12-08', priceCents: 700 },
    ]);
    assert.deepEqual(line.map((point) => point.priceCents), [900, 700]);
});
