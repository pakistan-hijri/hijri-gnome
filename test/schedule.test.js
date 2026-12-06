import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    addMinutes,
    nextEventOnDay,
    orderedEvents,
    prayerLabel,
    sehriIftar,
} from '../src/domain/schedule.js';

const day = {
    date: '2026-12-06',
    times: {
        fajr: '2026-12-06T05:28:00+05:00',
        sunrise: '2026-12-06T06:47:00+05:00',
        dhuhr: '2026-12-06T12:16:00+05:00',
        asr: '2026-12-06T16:09:00+05:00',
        maghrib: '2026-12-06T17:45:00+05:00',
        isha: '2026-12-06T19:04:00+05:00',
    },
};

const meta = { sehriOffsetMin: -10, iftarOffsetMin: 0 };

test('prayerLabel is Ramadan-aware', () => {
    assert.equal(prayerLabel('fajr', false), 'Fajr');
    assert.equal(prayerLabel('fajr', true), 'Sehri');
    assert.equal(prayerLabel('maghrib', true), 'Iftar');
    assert.equal(prayerLabel('isha', true), 'Isha');
});

test('addMinutes shifts an ISO instant', () => {
    assert.equal(addMinutes('2026-12-06T05:28:00+05:00', 10), '2026-12-06T00:38:00.000Z');
});

test('orderedEvents is ordered and applies Ramadan offsets', () => {
    const events = orderedEvents(day, meta, true);
    assert.deepEqual(
        events.map((event) => event.id),
        ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'],
    );
    assert.equal(events[0].label, 'Sehri');
    assert.equal(events[4].label, 'Iftar');
    // Fajr 05:28 minus 10 minutes is 05:18 Karachi.
    assert.equal(new Date(events[0].at).toISOString(), '2026-12-06T00:18:00.000Z');
});

test('nextEventOnDay picks the first future event and a rounded countdown', () => {
    const now = new Date('2026-12-06T11:00:00+05:00');
    const next = nextEventOnDay(now, day, meta, false);
    assert.equal(next.id, 'dhuhr');
    assert.equal(next.minutes, 76);
});

test('nextEventOnDay returns null after the last event', () => {
    const now = new Date('2026-12-06T23:00:00+05:00');
    assert.equal(nextEventOnDay(now, day, meta, false), null);
});

test("tomorrow's Fajr is the next event after Isha", () => {
    const tomorrow = {
        date: '2026-12-07',
        times: {
            ...day.times,
            fajr: '2026-12-07T05:29:00+05:00',
            sunrise: '2026-12-07T06:48:00+05:00',
            dhuhr: '2026-12-07T12:16:00+05:00',
            asr: '2026-12-07T16:09:00+05:00',
            maghrib: '2026-12-07T17:44:00+05:00',
            isha: '2026-12-07T19:03:00+05:00',
        },
    };
    const now = new Date('2026-12-06T23:00:00+05:00');
    assert.equal(nextEventOnDay(now, day, meta, false), null);
    assert.equal(nextEventOnDay(now, tomorrow, meta, false).id, 'fajr');
});

test('sehriIftar is only present in Ramadan', () => {
    assert.equal(sehriIftar(day, meta, 6), null);
    const pair = sehriIftar(day, meta, 9);
    assert.ok(pair !== null);
    assert.equal(new Date(pair.sehriEnds).toISOString(), '2026-12-06T00:18:00.000Z');
});
