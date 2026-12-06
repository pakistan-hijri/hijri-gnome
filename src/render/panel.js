/**
 * Compose the panel indicator's label text from a resolved today view, the
 * settings, and the current instant. Pure so it can be unit tested.
 */
import { formatCountdown, formatTime, minutesUntil } from './time.js';
import { shortHijriLabel } from '../domain/view.js';

const SEPARATOR = ' · ';
const COUNTDOWN_THRESHOLD_MINUTES = 12 * 60;

/**
 * @param {object} options
 * @param {object|null} options.view - resolved today view
 * @param {'date'|'next'|'both'} options.content
 * @param {'12h'|'24h'} options.format
 * @param {boolean} options.countdown
 * @param {Date} options.now
 */
export function panelLabel({ view, content, format, countdown, now }) {
    if (view === null) return '—';

    const parts = [];
    if (content === 'date' || content === 'both') {
        if (view.hijri !== null) parts.push(shortHijriLabel(view.hijri));
    }

    if (content === 'next' || content === 'both') {
        if (view.next !== null) {
            const time = formatTime(view.next.at, format);
            const label = `${view.next.label} ${time}`;
            const minutes = minutesUntil(now, view.next.at);
            const showCountdown = countdown && minutes <= COUNTDOWN_THRESHOLD_MINUTES;
            parts.push(showCountdown ? `${label}${SEPARATOR}${formatCountdown(minutes)}` : label);
        } else if (content === 'next') {
            parts.push('—');
        }
    }

    return parts.length === 0 ? '—' : parts.join(SEPARATOR);
}

/** A concise accessible tooltip/description for the indicator. */
export function panelTooltip({ view, format }) {
    if (view === null) return 'Hijri date unavailable';
    const date = `${view.hijri.day} ${view.hijri.monthName.en} ${view.hijri.year}`;
    if (view.next === null) return `${date}\n${view.city} · ${view.hijri.confidence}`;
    return `${date}\nNext: ${view.next.label} ${formatTime(view.next.at, format)}`;
}
