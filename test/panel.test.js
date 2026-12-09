import { test } from 'node:test';
import assert from 'node:assert/strict';

import { panelLabel, panelTooltip } from '../src/render/panel.js';
import { formatCountdown, formatTime, minutesUntil } from '../src/render/time.js';

const view = {
    city: 'karachi',
    ramadan: false,
    hijri: {
        day: 2,
        month: 6,
        year: 1448,
        monthName: { en: 'Jumada al-Thani', ur: 'جمادی الثانی' },
        confidence: 'confirmed',
    },
    current: { id: 'asr', label: 'Asr', at: '2026-12-06T16:09:00+05:00' },
    next: { id: 'maghrib', label: 'Maghrib', at: '2026-12-06T17:45:00+05:00', minutes: 86 },
};

test('formatTime honours 12h and 24h', () => {
    assert.equal(formatTime('2026-12-06T17:45:00+05:00', '24h'), '17:45');
    assert.equal(formatTime('2026-12-06T17:45:00+05:00', '12h'), '5:45 PM');
});

test('panelLabel shows current prayer, with optional next prayer and countdown', () => {
    const now = new Date('2026-12-06T16:19:00+05:00');
    const options = { view, format: '12h', countdown: true, now };
    const cases = [
        ['current alone', { content: 'current' }, 'Asr'],
        ['current and upcoming', { content: 'current-next' }, 'Asr · Maghrib in 1h 26m'],
        ['countdown off', { content: 'current-next', countdown: false }, 'Asr · Maghrib 5:45 PM'],
        ['next unavailable', { content: 'current-next', view: { ...view, next: null } }, 'Asr'],
        [
            'after sunrise',
            { content: 'current', view: { ...view, current: { id: 'sunrise' } } },
            'Between prayers',
        ],
        [
            'Hijri unavailable',
            { content: 'current-next', view: { ...view, hijri: null } },
            'Asr · Maghrib in 1h 26m',
        ],
    ];
    for (const [name, input, expected] of cases)
        assert.equal(panelLabel({ ...options, ...input }), expected, name);
    assert.match(panelTooltip(options), /Current prayer: Asr\nNext: Maghrib 5:45 PM/);
});

test('formatCountdown compacts durations', () => {
    assert.equal(formatCountdown(0), 'now');
    assert.equal(formatCountdown(12), '12m');
    assert.equal(formatCountdown(60), '1h');
    assert.equal(formatCountdown(86), '1h 26m');
});

test('minutesUntil rounds up and is never negative', () => {
    const now = new Date('2026-12-06T16:19:00+05:00');
    assert.equal(minutesUntil(now, '2026-12-06T17:45:00+05:00'), 86);
    assert.equal(
        minutesUntil(new Date('2026-12-06T18:00:00+05:00'), '2026-12-06T17:45:00+05:00'),
        0,
    );
});

test('panelLabel composes date, next, and both', () => {
    const now = new Date('2026-12-06T16:19:00+05:00');
    assert.equal(
        panelLabel({ view, content: 'date', format: '12h', countdown: true, now }),
        '2 Jumada II',
    );
    assert.equal(
        panelLabel({ view, content: 'next', format: '12h', countdown: true, now }),
        'Maghrib 5:45 PM · 1h 26m',
    );
    assert.equal(
        panelLabel({ view, content: 'both', format: '12h', countdown: false, now }),
        '2 Jumada II · Maghrib 5:45 PM',
    );
});

test('panelLabel drops the countdown beyond the threshold', () => {
    const early = new Date('2026-12-06T05:00:00+05:00');
    // 12h45m away, beyond the 12h threshold.
    assert.equal(
        panelLabel({ view, content: 'next', format: '24h', countdown: true, now: early }),
        'Maghrib 17:45',
    );
});

test('panelLabel handles a missing view', () => {
    assert.equal(
        panelLabel({
            view: null,
            content: 'both',
            format: '12h',
            countdown: true,
            now: new Date(),
        }),
        '\u2014',
    );
    assert.equal(panelTooltip({ view: null, format: '12h' }), 'Hijri date unavailable');
});
