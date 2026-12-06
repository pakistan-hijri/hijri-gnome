import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    addDays,
    daysInGregorianMonth,
    gregorianMonth,
    gregorianYear,
    isValidIsoDate,
    resolveDisplayDate,
    todayInPakistan,
    weekday,
} from '../src/domain/date.js';

test('todayInPakistan is timezone-independent', () => {
    // 2026-12-06 22:30 UTC is 2026-12-07 03:30 in Karachi.
    const instant = new Date('2026-12-06T22:30:00Z');
    assert.equal(todayInPakistan(instant), '2026-12-07');

    // 2026-12-06 18:59 UTC is 2026-12-06 23:59 in Karachi.
    const before = new Date('2026-12-06T18:59:00Z');
    assert.equal(todayInPakistan(before), '2026-12-06');
});

test('addDays crosses months and years', () => {
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2026-02-28', 1), '2026-03-01');
    assert.equal(addDays('2028-02-28', 1), '2028-02-29');
    assert.equal(addDays('2026-01-01', -1), '2025-12-31');
});

test('weekday is computed at Karachi noon', () => {
    // 2026-12-06 is a Sunday.
    assert.equal(weekday('2026-12-06'), 0);
    assert.equal(weekday('2026-12-07'), 1);
});

test('isValidIsoDate rejects impossible dates and bad shapes', () => {
    assert.equal(isValidIsoDate('2026-12-06'), true);
    assert.equal(isValidIsoDate('2026-02-30'), false);
    assert.equal(isValidIsoDate('2026-13-01'), false);
    assert.equal(isValidIsoDate('6-12-06'), false);
    assert.equal(isValidIsoDate('2026/12/06'), false);
});

test('daysInGregorianMonth counts correctly', () => {
    assert.equal(daysInGregorianMonth(2026, 12).length, 31);
    assert.equal(daysInGregorianMonth(2026, 2).length, 28);
    assert.equal(daysInGregorianMonth(2028, 2).length, 29);
    assert.equal(daysInGregorianMonth(2026, 12)[0], '2026-12-01');
    assert.equal(daysInGregorianMonth(2026, 12).at(-1), '2026-12-31');
});

test('gregorian getters read the date parts', () => {
    assert.equal(gregorianYear('1448-06-02'.replace(/\d{4}/u, '2026')), 2026);
    assert.equal(gregorianMonth('2026-11-13'), 11);
});

test('resolveDisplayDate advances after Maghrib only', () => {
    const maghrib = '2026-12-06T17:45:00+05:00';
    const before = new Date('2026-12-06T17:00:00+05:00');
    const after = new Date('2026-12-06T17:46:00+05:00');

    assert.deepEqual(
        resolveDisplayDate({
            now: before,
            civilDate: '2026-12-06',
            convention: 'after-maghrib',
            maghrib,
        }),
        { displayDate: '2026-12-06', afterMaghrib: false },
    );
    assert.deepEqual(
        resolveDisplayDate({
            now: after,
            civilDate: '2026-12-06',
            convention: 'after-maghrib',
            maghrib,
        }),
        { displayDate: '2026-12-07', afterMaghrib: true },
    );
    assert.deepEqual(
        resolveDisplayDate({
            now: after,
            civilDate: '2026-12-06',
            convention: 'midnight',
            maghrib,
        }),
        { displayDate: '2026-12-06', afterMaghrib: false },
    );
    assert.deepEqual(
        resolveDisplayDate({
            now: after,
            civilDate: '2026-12-06',
            convention: 'after-maghrib',
            maghrib: undefined,
        }),
        { displayDate: '2026-12-06', afterMaghrib: false },
    );
});
