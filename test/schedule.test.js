import { test } from 'node:test';
import assert from 'node:assert/strict';

import { orderedEvents, prayerStatus, sehriIftar } from '../src/domain/schedule.js';
import { HijriService } from '../src/domain/service.js';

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

test('prayer status follows the published boundaries and skips sunrise as the next prayer', () => {
    const events = orderedEvents(day);
    const cases = [
        ['before Fajr', '05:27:59', null, 'fajr'],
        ['at Fajr', '05:28:00', 'fajr', 'dhuhr'],
        ['at sunrise', '06:47:00', 'sunrise', 'dhuhr'],
        ['at Dhuhr', '12:16:00', 'dhuhr', 'asr'],
        ['at Maghrib', '17:45:00', 'maghrib', 'isha'],
        ['at Isha', '19:04:00', 'isha', null],
    ];
    for (const [name, time, currentId, nextId] of cases) {
        const { current, next } = prayerStatus(new Date(`${day.date}T${time}+05:00`), events);
        assert.equal(current?.id ?? null, currentId, name);
        assert.equal(next?.id ?? null, nextId, name);
    }
});

test('Sehri and Iftar offsets are separate from the prayer schedule', () => {
    const events = orderedEvents(day);
    assert.deepEqual(events[0], { id: 'fajr', label: 'Fajr', at: day.times.fajr });
    assert.deepEqual(events[4], { id: 'maghrib', label: 'Maghrib', at: day.times.maghrib });
    assert.equal(sehriIftar(day, meta, 6), null);
    const pair = sehriIftar(day, { ...meta, iftarOffsetMin: 3 }, 9);
    assert.equal(pair.sehriEnds, '2026-12-06T00:18:00.000Z');
    assert.equal(pair.iftar, '2026-12-06T12:48:00.000Z');
});

test('the service keeps prayer status on the civil schedule at Maghrib and across midnight', async () => {
    const cases = [
        [
            'after Maghrib',
            '2026-12-31T18:10:00+05:00',
            'after-maghrib',
            'maghrib',
            'isha',
            '2026-12-31',
            '2027-01-01',
            '2026-12-31',
        ],
        [
            'after Isha',
            '2026-12-31T23:30:00+05:00',
            'after-maghrib',
            'isha',
            'fajr',
            '2027-01-01',
            '2027-01-01',
            '2026-12-31',
        ],
        [
            'after midnight',
            '2027-01-01T03:00:00+05:00',
            'after-maghrib',
            'isha',
            'fajr',
            '2027-01-01',
            '2027-01-01',
            '2026-12-31',
        ],
        [
            'midnight convention',
            '2026-12-31T18:10:00+05:00',
            'midnight',
            'maghrib',
            'isha',
            '2026-12-31',
            '2026-12-31',
            '2026-12-31',
        ],
    ];
    for (const [
        name,
        instant,
        convention,
        current,
        next,
        nextDate,
        displayDate,
        currentDate,
    ] of cases) {
        const api = {
            calendarDay: async (date) => ({ hijri: date, month: date === '2026-12-31' ? 9 : 10 }),
            prayerDay: async (_city, _profile, date) => ({
                day: {
                    date,
                    times: Object.fromEntries(
                        Object.entries(day.times).map(([id, time]) => [
                            id,
                            time.replace(day.date, date),
                        ]),
                    ),
                },
                meta,
            }),
        };
        const settings = { convention, onChange: () => () => {} };
        const service = new HijriService({ api, settings, now: () => new Date(instant) });
        const view = await service.refresh();
        assert.equal(view.displayDate, displayDate, name);
        assert.equal(view.current.id, current, name);
        assert.ok(view.current.at.startsWith(currentDate), name);
        assert.equal(view.next.id, next, name);
        assert.ok(view.next.at.startsWith(nextDate), name);
        assert.ok(
            view.prayers.every(({ at }) => at.startsWith(view.civilDate)),
            name,
        );
        assert.equal(view.sehriIftar !== null, view.civilDate === '2026-12-31', name);
        service.destroy();
    }
});
