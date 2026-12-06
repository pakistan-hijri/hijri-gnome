/**
 * Compose the resolved "today" and panel view models from already-loaded data.
 * Pure: the clock, settings, calendar day, and prayer day are all injected.
 */
import { nextEventOnDay, orderedEvents, sehriIftar } from './schedule.js';

/** Assemble the full today view used by the details row and the panel menu. */
export function buildTodayView({
    now,
    hijri,
    prayer,
    meta,
    city,
    profile,
    convention,
    afterMaghrib,
}) {
    const ramadan = hijri.month === 9;
    const events = orderedEvents(prayer, meta, ramadan);
    const next = nextEventOnDay(now, prayer, meta, ramadan);

    return {
        city,
        profile,
        ramadan,
        afterMaghrib,
        convention,
        hijri: {
            date: hijri.hijri,
            day: hijri.day,
            month: hijri.month,
            year: hijri.year,
            monthName: hijri.monthName,
            confidence: hijri.confidence,
        },
        prayers: events,
        sehriIftar: sehriIftar(prayer, meta, hijri.month),
        next,
    };
}

/**
 * Short-form Hijri label for the panel, e.g. `2 Jumada II`. Falls back to the
 * full month name for months whose short form is not obvious.
 */
export function shortHijriLabel(hijri) {
    return `${hijri.day} ${shortMonthName(hijri.monthName.en)}`;
}

const SHORT_MONTHS = {
    Muharram: 'Muharram',
    Safar: 'Safar',
    'Rabi al-Awwal': 'Rabi I',
    'Rabi al-Thani': 'Rabi II',
    'Jumada al-Awwal': 'Jumada I',
    'Jumada al-Thani': 'Jumada II',
    Rajab: 'Rajab',
    'Sha’ban': 'Sha’ban',
    "Sha'ban": "Sha'ban",
    Ramadan: 'Ramadan',
    Shawwal: 'Shawwal',
    "Dhu al-Qi'dah": "Dhu al-Qi'dah",
    'Dhu al-Qi’dah': 'Dhu al-Qi’dah',
    'Dhu al-Hijjah': 'Dhu al-Hijjah',
};

function shortMonthName(english) {
    return SHORT_MONTHS[english] ?? english;
}
