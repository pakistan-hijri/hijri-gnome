/**
 * Compose the resolved "today" and panel view models from already-loaded data.
 * Pure: the clock, settings, calendar day, and prayer day are all injected.
 */
import { orderedEvents, prayerStatus, sehriIftar } from './schedule.js';

/** Assemble the panel view from the civil prayer day and displayed Hijri date. */
export function buildTodayView({
    now,
    hijri,
    civilHijri = hijri,
    prayer,
    meta,
    city,
    profile,
    convention,
    afterMaghrib,
}) {
    const ramadan = civilHijri?.month === 9;
    const prayers = orderedEvents(prayer);

    return {
        city,
        cityName: meta.cityName ?? city,
        profile,
        profileLabel: meta.profileLabel ?? profile,
        ramadan,
        afterMaghrib,
        convention,
        hijri: hijri && { ...hijri, date: hijri.hijri },
        prayers,
        sehriIftar: sehriIftar(prayer, meta, civilHijri?.month),
        ...prayerStatus(now, prayers),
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
