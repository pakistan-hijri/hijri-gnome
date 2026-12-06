import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    parseCalendarFile,
    parseCalendarIndex,
    parseCities,
    parsePrayerFile,
} from '../src/api/schema.js';
import { DataError } from '../src/api/errors.js';

const cityList = [{ id: 'karachi', name: 'Karachi', province: 'Sindh', timezone: 'Asia/Karachi' }];

test('parseCities accepts a minimal city and drops coordinates', () => {
    const cities = parseCities(cityList);
    assert.deepEqual(cities, [
        { id: 'karachi', name: 'Karachi', province: 'Sindh', timezone: 'Asia/Karachi' },
    ]);
});

test('parseCities rejects a non-array', () => {
    assert.throws(() => parseCities({}), DataError);
});

test('parseCalendarIndex maps nullable coverage', () => {
    const index = parseCalendarIndex({
        coverage_start: '2025-06-27',
        generated_at: '2026-11-21T09:22:41.389Z',
        baseline: 'islamic-umalqura (Intl)',
        hijri_years: [1447, 1448],
        confirmed_days: 532,
        confirmed_through: '2026-12-10',
    });
    assert.equal(index.coverageStart, '2025-06-27');
    assert.deepEqual(index.hijriYears, [1447, 1448]);
    assert.equal(index.confirmedDays, 532);
    assert.equal(index.confirmedThrough, '2026-12-10');
});

test('parseCalendarFile maps days and month names', () => {
    const file = parseCalendarFile({
        hijri_year: 1448,
        coverage_start: '2025-06-27',
        generated_at: 'x',
        baseline: 'b',
        days: {
            '2026-11-13': {
                hijri: '1448-06-02',
                year: 1448,
                month: 6,
                day: 2,
                month_name: { en: 'Jumada al-Thani', ur: 'جمادی الثانی' },
                confidence: 'confirmed',
            },
        },
    });
    assert.equal(file.hijriYear, 1448);
    assert.equal(file.days['2026-11-13'].day, 2);
    assert.equal(file.days['2026-11-13'].monthName.ur, 'جمادی الثانی');
});

test('parseCalendarFile rejects a bad confidence value with a path', () => {
    assert.throws(
        () =>
            parseCalendarFile({
                hijri_year: 1448,
                coverage_start: null,
                generated_at: 'x',
                baseline: 'b',
                days: {
                    '2026-11-13': {
                        hijri: '1448-06-02',
                        year: 1448,
                        month: 6,
                        day: 2,
                        month_name: { en: 'a', ur: 'b' },
                        confidence: 'maybe',
                    },
                },
            }),
        (error) => error instanceof DataError && /confidence/u.test(error.message),
    );
});

test('parseCalendarFile rejects a non-date day key', () => {
    assert.throws(
        () =>
            parseCalendarFile({
                hijri_year: 1448,
                coverage_start: null,
                generated_at: 'x',
                baseline: 'b',
                days: { '13-11-2026': {} },
            }),
        DataError,
    );
});

test('parsePrayerFile maps times and offsets', () => {
    const file = parsePrayerFile({
        city: 'karachi',
        city_name: 'Karachi',
        province: 'Sindh',
        profile: 'sunni_hanafi',
        profile_label: 'Sunni (Hanafi)',
        year: 2026,
        timezone: 'Asia/Karachi',
        generated_at: 'x',
        disclaimer: 'd',
        sehri_offset_min: 0,
        iftar_offset_min: 0,
        days: {
            '2026-12-06': {
                date: '2026-12-06',
                times: {
                    fajr: '2026-12-06T05:28:00+05:00',
                    sunrise: '2026-12-06T06:47:00+05:00',
                    dhuhr: '2026-12-06T12:16:00+05:00',
                    asr: '2026-12-06T16:09:00+05:00',
                    maghrib: '2026-12-06T17:45:00+05:00',
                    isha: '2026-12-06T19:04:00+05:00',
                },
            },
        },
    });
    assert.equal(file.meta.cityName, 'Karachi');
    assert.equal(file.days['2026-12-06'].times.maghrib, '2026-12-06T17:45:00+05:00');
});

test('parsePrayerFile rejects a missing prayer time', () => {
    assert.throws(
        () =>
            parsePrayerFile({
                city: 'karachi',
                city_name: 'Karachi',
                province: 'Sindh',
                profile: 'sunni_hanafi',
                profile_label: 'Sunni (Hanafi)',
                year: 2026,
                timezone: 'Asia/Karachi',
                generated_at: 'x',
                disclaimer: 'd',
                sehri_offset_min: 0,
                iftar_offset_min: 0,
                days: {
                    '2026-12-06': {
                        date: '2026-12-06',
                        times: { fajr: '2026-12-06T05:28:00+05:00' },
                    },
                },
            }),
        DataError,
    );
});
