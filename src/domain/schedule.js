/** Resolve prayer periods and Ramadan fasting times from the published schedule. */
export const PRAYER_IDS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

const LABELS = {
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
};

/** Add whole minutes to an ISO instant, returning an ISO instant. */
export function addMinutes(iso, minutes) {
    const instant = new Date(iso);
    if (Number.isNaN(instant.getTime())) return iso;
    return new Date(instant.getTime() + minutes * 60_000).toISOString();
}

export function orderedEvents(day) {
    return PRAYER_IDS.map((id) => ({
        id,
        label: LABELS[id],
        at: day.times[id],
    }));
}

/** Sunrise ends the Fajr period and is skipped when looking for the next prayer. */
export function prayerStatus(now, events) {
    const instant = now.getTime();
    return {
        current: events.findLast((event) => Date.parse(event.at) <= instant) ?? null,
        next:
            events.find((event) => event.id !== 'sunrise' && Date.parse(event.at) > instant) ??
            null,
    };
}

/** Sehri-end and Iftar instants for a Ramadan day, else null. */
export function sehriIftar(day, meta, hijriMonth) {
    if (hijriMonth !== 9) return null;
    return {
        sehriEnds: addMinutes(day.times.fajr, meta.sehriOffsetMin),
        iftar: addMinutes(day.times.maghrib, meta.iftarOffsetMin),
    };
}
