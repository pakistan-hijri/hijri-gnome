import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    buildHijriMonth,
    calendarYearsForMonth,
    hijriHeaderLabel,
    mergeDays,
} from '../src/domain/calendar.js';

/** A synthetic year file: consecutive days from a start date, from `month` 6. */
function syntheticFile({ start, hijriYear = 1448, hijriMonth = 6, count = 30, name }) {
    const monthName = name ? { en: name, ur: name } : { en: 'Jumada al-Thani', ur: 'جمادی الثانی' };
    const days = {};
    let gregorian = new Date(`${start}T00:00:00Z`);
    for (let index = 0; index < count; index++) {
        const date = gregorian.toISOString().slice(0, 10);
        const day = index + 1;
        days[date] = {
            hijri: `${hijriYear}-${String(hijriMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
            year: hijriYear,
            month: hijriMonth,
            day,
            monthName,
            confidence: 'confirmed',
        };
        gregorian = new Date(gregorian.getTime() + 24 * 60 * 60 * 1000);
    }
    return { hijriYear, coverageStart: start, generatedAt: '', baseline: '', days };
}

test('buildHijriMonth maps every covered Gregorian day in the month', () => {
    // 2026-05-18 + 29 days lands inside May and June 2026.
    const file = syntheticFile({ start: '2026-05-18', count: 45 });
    const plan = buildHijriMonth({ year: 2026, month: 5, yearFiles: [file] });

    assert.equal(plan.covered, 14); // 18–31 May
    assert.equal(plan.days.get('2026-05-18').day, 1);
    assert.equal(plan.days.get('2026-05-31').day, 14);
    assert.equal(plan.days.has('2026-05-17'), false);
});

test('header picks the Hijri month with the most covered days', () => {
    const file = syntheticFile({ start: '2026-05-18', count: 45 });
    const plan = buildHijriMonth({ year: 2026, month: 6, yearFiles: [file] });
    // All of June is covered (30 days), all one Hijri month continuing from May.
    assert.equal(plan.covered, 30);
    assert.ok(plan.headerHijri !== null);
    assert.equal(plan.confidence, 'confirmed');
});

test('header reports the majority month when a month straddles two', () => {
    const first = syntheticFile({ start: '2026-05-01', hijriMonth: 5, count: 30 });
    const second = syntheticFile({ start: '2026-05-31', hijriMonth: 6, count: 30 });
    delete first.days['2026-05-31'];

    const plan = buildHijriMonth({ year: 2026, month: 5, yearFiles: [first, second] });
    // May 1–30 is month 5; May 31 is month 6. Header stays month 5 (30 > 1).
    assert.equal(plan.headerHijri.month, 5);
    assert.equal(plan.monthNames.length, 2);
});

test('a month spanning two Hijri months reports both names in day order', () => {
    // May 2026 starts in Hijri month 9 (Ramadan), flips to month 10 (Shawwal).
    const first = syntheticFile({ start: '2026-04-18', hijriMonth: 9, count: 30, name: 'Ramadan' });
    const second = syntheticFile({
        start: '2026-05-18',
        hijriMonth: 10,
        count: 30,
        name: 'Shawwal',
    });

    const plan = buildHijriMonth({ year: 2026, month: 5, yearFiles: [first, second] });
    assert.equal(plan.monthNames.length, 2);
    assert.deepEqual(
        plan.monthNames.map((name) => name.en),
        ['Ramadan', 'Shawwal'],
    );
});

test('mixed confidence when days disagree', () => {
    const file = syntheticFile({ start: '2026-05-18', count: 30 });
    const dates = Object.keys(file.days);
    file.days[dates[0]].confidence = 'predicted';
    const plan = buildHijriMonth({ year: 2026, month: 5, yearFiles: [file] });
    assert.equal(plan.confidence, 'mixed');
});

test('a month wholly outside coverage has no days and no header', () => {
    const file = syntheticFile({ start: '2026-05-18', count: 10 });
    const plan = buildHijriMonth({ year: 2027, month: 1, yearFiles: [file] });
    assert.equal(plan.covered, 0);
    assert.equal(plan.headerHijri, null);
    assert.equal(plan.confidence, null);
    assert.equal(hijriHeaderLabel(plan.headerHijri), '');
});

test('mergeDays overlays later files', () => {
    const a = { days: { '2026-01-01': { day: 1 } } };
    const b = { days: { '2026-01-01': { day: 2 }, '2026-01-02': { day: 3 } } };
    const merged = mergeDays([a, b]);
    assert.equal(merged['2026-01-01'].day, 2);
    assert.equal(merged['2026-01-02'].day, 3);
});

test('calendarYearsForMonth brackets the month with candidate years', () => {
    const years = calendarYearsForMonth({
        year: 2026,
        month: 6,
        publishedYears: [1447, 1448, 1449],
    });
    assert.ok(years.includes(1448));
    assert.ok(years.length >= 1);
});

test('hijriHeaderLabel formats month and year', () => {
    assert.equal(
        hijriHeaderLabel({ month: 6, year: 1448, monthName: { en: 'Jumada al-Thani', ur: '' } }),
        'Jumada al-Thani 1448',
    );
});
