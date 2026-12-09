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
 * @param {'current-next'|'current'|'next'|'date'|'both'} options.content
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

    const current = currentLabel(view);
    if ((content === 'current' || content === 'current-next') && current) parts.push(current);

    if ((content === 'current-next' || content === 'next' || content === 'both') && view.next) {
        const time = formatTime(view.next.at, format);
        const minutes = minutesUntil(now, view.next.at);
        const showCountdown = countdown && minutes <= COUNTDOWN_THRESHOLD_MINUTES;
        const label = `${view.next.label} ${time}`;
        if (content === 'current-next' && showCountdown && minutes > 0)
            parts.push(`${view.next.label} in ${formatCountdown(minutes)}`);
        else parts.push(showCountdown ? `${label}${SEPARATOR}${formatCountdown(minutes)}` : label);
    }

    return parts.length === 0 ? '—' : parts.join(SEPARATOR);
}

/** A concise accessible tooltip/description for the indicator. */
export function panelTooltip({ view, format }) {
    if (view === null) return 'Hijri date unavailable';
    const lines = [];
    const { hijri, current, next } = view;
    if (hijri) lines.push(`${hijri.day} ${hijri.monthName.en} ${hijri.year}`);
    if (current)
        lines.push(
            current.id === 'sunrise' ? currentLabel(view) : `Current prayer: ${current.label}`,
        );
    if (next) lines.push(`Next: ${next.label} ${formatTime(next.at, format)}`);
    return lines.join('\n') || 'Prayer times unavailable';
}

function currentLabel(view) {
    return view.current?.id === 'sunrise' ? 'Between prayers' : view.current?.label;
}
