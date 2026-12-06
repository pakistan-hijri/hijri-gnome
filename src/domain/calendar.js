/**
 * Pure assembly of the Hijri view for a Gregorian month, matching the dates the
 * GNOME calendar paints.
 */
import { daysInGregorianMonth } from './date.js';
import { candidateYears } from './hijri-year.js';

/**
 * Build the Hijri annotation for a Gregorian month.
 *
 * @param {object} input
 * @param {number} input.year - Gregorian year
 * @param {number} input.month - Gregorian month, 1-12
 * @param {object[]} input.yearFiles - loaded calendar files
 */
export function buildHijriMonth({ year, month, yearFiles }) {
    const lookup = mergeDays(yearFiles);
    const days = new Map();
    const counts = new Map();
    const names = new Map();
    const order = [];

    for (const date of daysInGregorianMonth(year, month)) {
        const entry = lookup[date];
        if (entry === undefined) continue;
        days.set(date, entry);
        const key = `${entry.year}-${entry.month}`;
        if (!counts.has(key)) order.push(key);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        names.set(key, entry.monthName);
    }

    const headerKey = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const headerHijri =
        headerKey === undefined ? null : describeHeader(headerKey, names.get(headerKey));
    // Keep month names in the order they first appear across the month's days.
    const touchedNames = order.map((key) => names.get(key));
    const confidences = new Set([...days.values()].map((entry) => entry.confidence));

    return {
        days,
        monthNames: touchedNames,
        headerHijri,
        confidence:
            confidences.size === 0 ? null : confidences.size === 1 ? [...confidences][0] : 'mixed',
        covered: days.size,
    };
}

/** Merge the `days` maps of one or more loaded calendar files. */
export function mergeDays(yearFiles) {
    const merged = {};
    for (const file of yearFiles) {
        if (file?.days !== undefined) Object.assign(merged, file.days);
    }
    return merged;
}

/**
 * The Hijri calendar year files a Gregorian month could be spread across. The
 * first day and the last day of the month bracket the range.
 */
export function calendarYearsForMonth({ year, month, publishedYears }) {
    const days = daysInGregorianMonth(year, month);
    const first = days[0];
    const last = days[days.length - 1];
    const years = new Set([
        ...candidateYears(first, publishedYears),
        ...candidateYears(last, publishedYears),
    ]);
    return [...years];
}

/** Header label for a Hijri month, e.g. `Jumada al-Thani 1448`. */
export function hijriHeaderLabel(headerHijri) {
    if (headerHijri === null) return '';
    return `${headerHijri.monthName.en} ${headerHijri.year}`;
}

function describeHeader(key, monthName) {
    const [hijriYear, hijriMonth] = key.split('-').map(Number);
    return { month: hijriMonth, year: hijriYear, monthName };
}
