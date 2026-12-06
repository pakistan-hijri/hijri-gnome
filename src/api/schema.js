/**
 * Shape validation and wire-to-domain mapping for every hijri-api payload.
 *
 * Validators check exactly the fields the extension reads and throw a
 * `DataError` naming the missing or invalid path, so a malformed publication is
 * reported precisely and never shown as partial data.
 */
import { DataError } from './errors.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const CONFIDENCES = ['confirmed', 'estimated', 'predicted', 'unconfirmed'];

export function parseCities(input) {
    if (!Array.isArray(input)) throw new DataError('root: expected a city array.');
    return input.map((city, index) => {
        const at = `[${index}]`;
        return {
            id: string(city, 'id', at),
            name: string(city, 'name', at),
            province: string(city, 'province', at),
            timezone: string(city, 'timezone', at),
        };
    });
}

export function parseCalendarIndex(input) {
    return {
        coverageStart: nullableDate(input, 'coverage_start'),
        generatedAt: string(input, 'generated_at', 'root'),
        baseline: string(input, 'baseline', 'root'),
        hijriYears: numberArray(input, 'hijri_years', 'root'),
        confirmedDays: optionalInteger(input, 'confirmed_days'),
        confirmedThrough: nullableDate(input, 'confirmed_through'),
    };
}

export function parseCalendarFile(input) {
    const days = record(input, 'days', 'root');
    const mapped = {};
    for (const [date, entry] of Object.entries(days)) {
        if (!DATE_PATTERN.test(date))
            throw new DataError(`days: key "${date}" is not a YYYY-MM-DD date.`);
        mapped[date] = {
            hijri: string(entry, 'hijri', `days.${date}`),
            year: integer(entry, 'year', `days.${date}`),
            month: integer(entry, 'month', `days.${date}`),
            day: integer(entry, 'day', `days.${date}`),
            monthName: {
                en: string(monthName(entry, `days.${date}`), 'en', `days.${date}.month_name`),
                ur: string(monthName(entry, `days.${date}`), 'ur', `days.${date}.month_name`),
            },
            confidence: confidence(entry, `days.${date}`),
            sources: stringArray(entry, 'sources'),
        };
    }
    return {
        hijriYear: integer(input, 'hijri_year', 'root'),
        coverageStart: nullableDate(input, 'coverage_start'),
        generatedAt: string(input, 'generated_at', 'root'),
        baseline: string(input, 'baseline', 'root'),
        days: mapped,
    };
}

export function parsePrayerFile(input) {
    const days = record(input, 'days', 'root');
    const mapped = {};
    for (const [date, entry] of Object.entries(days)) {
        if (!DATE_PATTERN.test(date))
            throw new DataError(`days: key "${date}" is not a YYYY-MM-DD date.`);
        const times = record(entry, 'times', `days.${date}`);
        mapped[date] = {
            date,
            times: {
                fajr: iso(times, 'fajr', `days.${date}.times`),
                sunrise: iso(times, 'sunrise', `days.${date}.times`),
                dhuhr: iso(times, 'dhuhr', `days.${date}.times`),
                asr: iso(times, 'asr', `days.${date}.times`),
                maghrib: iso(times, 'maghrib', `days.${date}.times`),
                isha: iso(times, 'isha', `days.${date}.times`),
            },
        };
    }
    return {
        meta: {
            city: string(input, 'city', 'root'),
            cityName: string(input, 'city_name', 'root'),
            province: string(input, 'province', 'root'),
            profile: string(input, 'profile', 'root'),
            profileLabel: string(input, 'profile_label', 'root'),
            year: integer(input, 'year', 'root'),
            timezone: string(input, 'timezone', 'root'),
            disclaimer: string(input, 'disclaimer', 'root'),
            sehriOffsetMin: finiteNumber(input, 'sehri_offset_min', 'root'),
            iftarOffsetMin: finiteNumber(input, 'iftar_offset_min', 'root'),
        },
        days: mapped,
    };
}

function asObject(value, path) {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        throw new DataError(`${path}: expected an object.`);
    return value;
}

function string(object, key, path) {
    const value = asObject(object, path)[key];
    if (typeof value !== 'string' || value.length === 0)
        throw new DataError(`${path}.${key}: expected a non-empty string.`);
    return value;
}

function integer(object, key, path) {
    const value = asObject(object, path)[key];
    if (!Number.isInteger(value)) throw new DataError(`${path}.${key}: expected an integer.`);
    return value;
}

function optionalInteger(object, key) {
    const value = object[key];
    return Number.isInteger(value) ? value : undefined;
}

function finiteNumber(object, key, path) {
    const value = asObject(object, path)[key];
    if (typeof value !== 'number' || !Number.isFinite(value))
        throw new DataError(`${path}.${key}: expected a finite number.`);
    return value;
}

function iso(object, key, path) {
    const value = string(object, key, path);
    if (Number.isNaN(Date.parse(value)))
        throw new DataError(`${path}.${key}: expected an ISO date-time.`);
    return value;
}

function nullableDate(object, key) {
    const value = asObject(object, 'root')[key];
    if (value === null) return null;
    if (typeof value !== 'string' || !DATE_PATTERN.test(value))
        throw new DataError(`root.${key}: expected a YYYY-MM-DD date or null.`);
    return value;
}

function record(object, key, path) {
    const value = asObject(object, path)[key];
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        throw new DataError(`${path}.${key}: expected an object map.`);
    return value;
}

function monthName(entry, path) {
    return asObject(asObject(entry, path).month_name, `${path}.month_name`);
}

function confidence(entry, path) {
    const value = entry.confidence;
    if (!CONFIDENCES.includes(value))
        throw new DataError(`${path}.confidence: expected one of ${CONFIDENCES.join(', ')}.`);
    return value;
}

function stringArray(object, key) {
    const value = object[key];
    if (value === undefined) return undefined;
    if (!Array.isArray(value) || value.some((item) => typeof item !== 'string'))
        throw new DataError(`root.${key}: expected an array of strings.`);
    return value;
}

function numberArray(object, key, path) {
    const value = asObject(object, path)[key];
    if (!Array.isArray(value) || value.some((item) => !Number.isInteger(item)))
        throw new DataError(`${path}.${key}: expected an array of integers.`);
    return value;
}
