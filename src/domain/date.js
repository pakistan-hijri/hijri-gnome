/**
 * Pure Pakistan civil-date arithmetic, weekday, and day rollover.
 *
 * Every date is a `YYYY-MM-DD` string in Asia/Karachi. Nothing here reads the
 * machine timezone or the clock; callers inject `now`.
 */
const TIME_ZONE = 'Asia/Karachi';
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

/** The Asia/Karachi civil date for an instant, as `YYYY-MM-DD`. */
export function todayInPakistan(now) {
    const parts = formatter.formatToParts(now);
    const value = (type) => parts.find((part) => part.type === type)?.value ?? '';
    return `${value('year')}-${value('month')}-${value('day')}`;
}

/** Shift a `YYYY-MM-DD` date by a whole number of days, in UTC. */
export function addDays(date, days) {
    const [year, month, day] = dateParts(date);
    const shifted = new Date(Date.UTC(year, month - 1, day + days));
    return shifted.toISOString().slice(0, 10);
}

/** Gregorian year of a `YYYY-MM-DD` date. */
export function gregorianYear(date) {
    return dateParts(date)[0];
}

/**
 * Format a JavaScript `Date` as a `YYYY-MM-DD` string in the machine's local
 * timezone. Used for shell calendar cells, whose `Date` objects are local.
 */
export function localIsoDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/** Gregorian month (1-12) of a `YYYY-MM-DD` date. */
export function gregorianMonth(date) {
    return dateParts(date)[1];
}

/** Weekday index 0-6 (Sunday-Saturday), evaluated at Karachi noon. */
export function weekday(date) {
    const instant = new Date(`${date}T12:00:00+05:00`);
    return Number.isNaN(instant.getTime()) ? 0 : instant.getUTCDay();
}

/** True when the string is a real calendar date in `YYYY-MM-DD` form. */
export function isValidIsoDate(value) {
    if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
    const [year, month, day] = dateParts(value);
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() === month - 1 &&
        parsed.getUTCDate() === day
    );
}

/** Every `YYYY-MM-DD` date in a Gregorian month, in order. */
export function daysInGregorianMonth(year, month) {
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const prefix = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
    return Array.from(
        { length: count },
        (_, index) => `${prefix}-${String(index + 1).padStart(2, '0')}`,
    );
}

/**
 * Resolve the Islamic display date for an instant.
 *
 * The after-Maghrib convention advances one civil day once `now` reaches that
 * day's Maghrib. The midnight convention, or a missing Maghrib, never advances.
 */
export function resolveDisplayDate({ now, civilDate, convention, maghrib }) {
    if (convention === 'midnight' || maghrib === undefined)
        return { displayDate: civilDate, afterMaghrib: false };

    const maghribInstant = new Date(maghrib);
    if (Number.isNaN(maghribInstant.getTime()))
        return { displayDate: civilDate, afterMaghrib: false };

    return now.getTime() >= maghribInstant.getTime()
        ? { displayDate: addDays(civilDate, 1), afterMaghrib: true }
        : { displayDate: civilDate, afterMaghrib: false };
}

function dateParts(date) {
    const [year, month, day] = date.split('-').map(Number);
    return [year ?? 0, month ?? 0, day ?? 0];
}
