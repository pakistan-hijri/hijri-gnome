/**
 * Validated, cached access to the hijri-api contract.
 *
 * Every method returns typed domain objects; failures are typed errors. Year
 * files are memoized for the session so a redraw never refetches.
 */
import { CoverageError, DataError, HttpError } from './errors.js';
import { fetchJson } from './http.js';
import { parseCalendarFile, parseCalendarIndex, parseCities, parsePrayerFile } from './schema.js';
import { candidateYears } from '../domain/hijri-year.js';
import { gregorianYear } from '../domain/date.js';

export const DEFAULT_BASE_URL = 'https://pakistan-hijri.github.io/hijri-api';

const TTL = {
    cities: 7 * 24 * 60 * 60 * 1000,
    index: 7 * 24 * 60 * 60 * 1000,
    calendar: 12 * 60 * 60 * 1000,
    prayer: 30 * 24 * 60 * 60 * 1000,
};

export class HijriApi {
    /**
     * @param {object} options
     * @param {FileCache} options.cache
     * @param {string} [options.baseUrl]
     * @param {() => Date} options.now
     * @param {object} [options.session] - a Soup.Session, for tests
     */
    constructor({ cache, baseUrl = DEFAULT_BASE_URL, now, session }) {
        this._cache = cache;
        this._baseUrl = baseUrl.replace(/\/+$/, '');
        this._now = now;
        this._session = session;
        this._memo = new Map();
        this._index = undefined;
    }

    /** Load and validate the city list. */
    async cities() {
        return this._load('/cities.json', TTL.cities, parseCities);
    }

    /** Load the calendar index (coverage, years). */
    async index() {
        this._index ??= this._load('/hijri/index.json', TTL.index, parseCalendarIndex).catch(
            (error) => {
                this._index = undefined;
                throw error;
            },
        );
        return this._index;
    }

    /** Load one Hijri calendar year file. */
    calendarYear(year) {
        return this._memoized(`calendar/${year}`, () =>
            this._load(`/hijri/calendar/${year}.json`, TTL.calendar, parseCalendarFile),
        );
    }

    /** Load one city/profile Gregorian-year prayer file. */
    prayerYear(city, profile, year) {
        return this._memoized(`prayer/${city}/${profile}/${year}`, () =>
            this._load(`/prayer/${city}/${profile}/${year}.json`, TTL.prayer, parsePrayerFile),
        );
    }

    /**
     * The published day entry for a Gregorian date, searching the candidate
     * year files. Throws `CoverageError` when no file covers the date.
     */
    async calendarDay(date) {
        const index = await this.index();
        if (index.coverageStart !== null && date < index.coverageStart) {
            throw new CoverageError(
                `Hijri data starts at ${index.coverageStart}; ${date} is before coverage.`,
            );
        }

        for (const year of candidateYears(date, index.hijriYears)) {
            let file;
            try {
                file = await this.calendarYear(year);
            } catch (error) {
                if (error instanceof HttpError && error.status === 404) continue;
                throw error;
            }
            const day = file.days[date];
            if (day !== undefined) return day;
        }

        throw new CoverageError(`No published Hijri calendar contains ${date}.`);
    }

    /** The prayer day and metadata for a Gregorian date. */
    async prayerDay(city, profile, date) {
        const file = await this.prayerYear(city, profile, gregorianYear(date));
        const day = file.days[date];
        if (day === undefined)
            throw new DataError(`No prayer times for ${city} (${profile}) on ${date}.`);
        return { day, meta: file.meta };
    }

    async _memoized(key, load) {
        const existing = this._memo.get(key);
        if (existing !== undefined) return existing;
        const promise = load().catch((error) => {
            this._memo.delete(key);
            throw error;
        });
        this._memo.set(key, promise);
        return promise;
    }

    async _load(path, ttlMs, parse) {
        const url = `${this._baseUrl}${path}`;

        const fresh = await this._cache.getFresh(url, ttlMs);
        if (fresh !== undefined) return parse(fresh.body);

        try {
            const body = await fetchJson({ url, session: this._session });
            await this._cache.set(url, body);
            return parse(body);
        } catch (error) {
            if (error instanceof DataError) throw error;
            if (error instanceof HttpError && error.status < 500) throw error;

            const stale = await this._cache.getStale(url);
            if (stale !== undefined) {
                console.warn(`[hijri] serving cached ${path} (fetched ${stale.fetchedAt})`);
                return parse(stale.body);
            }
            throw error;
        }
    }
}
