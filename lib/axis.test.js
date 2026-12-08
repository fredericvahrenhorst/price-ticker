import assert from 'node:assert/strict';
import test from 'node:test';
import { axisMarks, rangeStart } from './axis.js';
import { berlinMidnight } from './day.js';

test('today starts at Berlin midnight', () => {
    const now = new Date('2026-12-08T11:16:00Z');
    assert.equal(new Date(rangeStart(1, now)).toISOString(), '2026-12-07T23:00:00.000Z');
    assert.equal(berlinMidnight(new Date('2026-07-08T10:00:00Z')), Date.parse('2026-07-07T22:00:00.000Z'));
});

test('a week starts six Berlin midnights before today', () => {
    const now = new Date('2026-12-08T11:16:00Z');
    assert.equal(new Date(rangeStart(7, now)).toISOString(), '2026-12-01T23:00:00.000Z');
});

test('today uses at most six clock marks', () => {
    const start = Date.parse('2026-12-07T23:00:00.000Z');
    const end = Date.parse('2026-12-08T11:16:00.000Z');
    const marks = axisMarks(start, end, 6);
    assert.ok(marks.length <= 6);
    assert.ok(marks.length >= 2);
    assert.equal(marks[0].at, start);
    assert.equal(marks.every((mark) => mark.kind === 'time'), true);
    assert.deepEqual(marks.map((mark) => new Date(mark.at).toISOString()), [
        '2026-12-07T23:00:00.000Z',
        '2026-12-08T02:00:00.000Z',
        '2026-12-08T05:00:00.000Z',
        '2026-12-08T08:00:00.000Z',
        '2026-12-08T11:00:00.000Z',
    ]);
    assert.ok(marks.every((mark, index) => index === 0 || mark.at > marks[index - 1].at));
    assert.ok(marks.every((mark) => mark.at >= start && mark.at <= end));
});

test('longer ranges use at most six day marks and keep both ends', () => {
    const start = Date.parse('2026-06-08T22:00:00.000Z');
    const end = Date.parse('2026-12-08T11:16:00.000Z');
    const marks = axisMarks(start, end, 6);
    assert.equal(marks.length, 6);
    assert.equal(marks.every((mark) => mark.kind === 'day'), true);
    assert.equal(marks[0].at, start);
    assert.equal(marks[marks.length - 1].at >= Date.parse('2026-12-07T23:00:00.000Z'), true);
});
