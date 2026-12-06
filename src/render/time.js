/**
 * Pakistan-zoned time, countdown, and clock formatting for the panel and menu.
 *
 * The 12-hour string is assembled from parts rather than a locale pattern so the
 * separator and AM/PM spacing are identical on every ICU build.
 */
const TIME_ZONE = 'Asia/Karachi';

const parts24 = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
});

/** Format an ISO instant as a clock time in the requested convention. */
export function formatTime(iso, format = '12h') {
    const instant = new Date(iso);
    if (Number.isNaN(instant.getTime())) return '--:--';

    const parts = parts24.formatToParts(instant);
    const value = (type) => parts.find((part) => part.type === type)?.value ?? '00';
    const hour24 = Number(value('hour')) % 24;
    const minute = value('minute');

    if (format === '24h') return `${String(hour24).padStart(2, '0')}:${minute}`;

    const period = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${hour12}:${minute} ${period}`;
}

/** A compact countdown such as `now`, `12m`, `1h 26m`, `2h`. */
export function formatCountdown(minutes) {
    if (!Number.isFinite(minutes) || minutes <= 0) return 'now';
    const hours = Math.floor(minutes / 60);
    const remainder = Math.round(minutes % 60);
    if (hours === 0) return `${remainder}m`;
    if (remainder === 0) return `${hours}h`;
    return `${hours}h ${remainder}m`;
}

/** Whole minutes from `now` to an ISO instant, rounded up, never negative. */
export function minutesUntil(now, iso) {
    const target = new Date(iso).getTime();
    if (Number.isNaN(target)) return 0;
    return Math.max(0, Math.ceil((target - now.getTime()) / 60_000));
}
