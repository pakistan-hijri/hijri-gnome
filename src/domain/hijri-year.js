/**
 * Approximate Hijri year for a Gregorian date and the ordered list of calendar
 * year files that could contain it. Used only to decide which files to load;
 * the returned Hijri date always comes from the published data.
 */
const TIME_ZONE = 'Asia/Karachi';

const yearFormatter = new Intl.DateTimeFormat('en', {
    calendar: 'islamic-umalqura',
    timeZone: TIME_ZONE,
    year: 'numeric',
});

/** Best-effort Hijri year for a `YYYY-MM-DD` date, for file selection only. */
export function estimateHijriYear(date) {
    const noon = new Date(`${date}T12:00:00+05:00`);
    if (!Number.isNaN(noon.getTime())) {
        const year = Number(yearFormatter.format(noon).replace(/\D/g, ''));
        if (Number.isInteger(year) && year > 0) return year;
    }
    const gregorian = Number(date.slice(0, 4));
    return Math.floor(((gregorian - 622) * 33) / 32);
}

/**
 * Year files to try for a Gregorian date, most likely first. Includes the
 * published years so a date on a file boundary is still found.
 */
export function candidateYears(date, publishedYears = []) {
    const estimate = estimateHijriYear(date);
    const ordered = [estimate, estimate - 1, estimate + 1, ...publishedYears];
    return [...new Set(ordered)].filter((year) => Number.isInteger(year) && year > 0);
}
