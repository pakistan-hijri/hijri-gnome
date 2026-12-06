/**
 * Pure prayer ordering, next-event selection, Ramadan offsets, and labels.
 */
export const PRAYER_IDS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const LABELS = {
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
};

/** Ramadan-aware label for a prayer; Fajr becomes Sehri, Maghrib becomes Iftar. */
export function prayerLabel(id, ramadan = false) {
    if (ramadan && id === 'fajr') return 'Sehri';
    if (ramadan && id === 'maghrib') return 'Iftar';
    return LABELS[id];
}

/** Add whole minutes to an ISO instant, returning an ISO instant. */
export function addMinutes(iso, minutes) {
    const instant = new Date(iso);
    if (Number.isNaN(instant.getTime())) return iso;
    return new Date(instant.getTime() + minutes * 60_000).toISOString();
}

/**
 * The prayer event instants for a day, in order. During Ramadan the Fajr and
 * Maghrib instants carry the file's Sehri/Iftar offsets so the same list drives
 * both the countdown and the labels.
 */
export function orderedEvents(day, meta, ramadan) {
    return PRAYER_IDS.map((id) => ({
        id,
        label: prayerLabel(id, ramadan),
        at: eventInstant(day, id, meta, ramadan),
    }));
}

function eventInstant(day, id, meta, ramadan) {
    if (!ramadan || meta === undefined) return day.times[id];
    if (id === 'fajr') return addMinutes(day.times.fajr, meta.sehriOffsetMin);
    if (id === 'maghrib') return addMinutes(day.times.maghrib, meta.iftarOffsetMin);
    return day.times[id];
}

/**
 * The next event strictly after `now` on the given day, or null when every
 * event has passed (so the caller can advance to tomorrow's Fajr).
 */
export function nextEventOnDay(now, day, meta, ramadan) {
    for (const event of orderedEvents(day, meta, ramadan)) {
        const at = new Date(event.at).getTime();
        if (Number.isNaN(at) || at <= now.getTime()) continue;
        return {
            id: event.id,
            label: event.label,
            at: event.at,
            minutes: Math.max(0, Math.ceil((at - now.getTime()) / 60_000)),
        };
    }
    return null;
}

/** Sehri-end and Iftar instants for a Ramadan day, else null. */
export function sehriIftar(day, meta, hijriMonth) {
    if (hijriMonth !== 9) return null;
    return {
        sehriEnds: addMinutes(day.times.fajr, meta.sehriOffsetMin),
        iftar: addMinutes(day.times.maghrib, meta.iftarOffsetMin),
    };
}
