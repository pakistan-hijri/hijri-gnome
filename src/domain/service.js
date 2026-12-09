/**
 * Data resolution shared by every UI surface: resolves today's civil and
 * display dates, loads the Hijri and prayer days, and emits `updated` when new
 * data or settings make the resolved view change.
 *
 * This is the only place that joins the calendar and prayer data, matching the
 * CLI's single source of truth.
 */
import { Emitter } from '../lib/emitter.js';
import { addDays, gregorianYear, resolveDisplayDate, todayInPakistan } from '../domain/date.js';
import { buildTodayView } from '../domain/view.js';
import { orderedEvents, prayerStatus } from '../domain/schedule.js';

export class HijriService {
    /**
     * @param {object} options
     * @param {object} options.api - HijriApi
     * @param {object} options.settings - SettingsStore
     * @param {() => Date} [options.now]
     */
    constructor({ api, settings, now = () => new Date() }) {
        this._api = api;
        this._settings = settings;
        this._now = now;
        this._emitter = new Emitter();
        this._today = null;
        this._inflight = null;
        this._unsubscribe = settings.onChange(() => this.refresh());
    }

    /** Subscribe to resolved-view updates; returns an unsubscribe function. */
    onUpdated(handler) {
        return this._emitter.on('updated', handler);
    }

    /** The most recently resolved today view, or null before the first load. */
    get today() {
        return this._today;
    }

    /** Load the calendar index once (for coverage display). */
    async index() {
        return this._api.index();
    }

    /**
     * Recompute today's resolved view. Concurrent calls share one load. Emits
     * `updated` on success and stays on the previous view on failure.
     */
    refresh() {
        if (this._inflight !== null) return this._inflight;

        this._inflight = this._load()
            .then((view) => {
                this._today = view;
                this._emitter.emit('updated', view);
                return view;
            })
            .catch((error) => {
                console.warn('[hijri] refresh failed:', error);
                return this._today;
            })
            .finally(() => {
                this._inflight = null;
            });

        return this._inflight;
    }

    async _load() {
        const now = this._now();
        const civilDate = todayInPakistan(now);
        const { city, profile, convention } = this._settings;

        const civilPrayer = await this._api.prayerDay(city, profile, civilDate);
        const { displayDate, afterMaghrib } = resolveDisplayDate({
            now,
            civilDate,
            convention,
            maghrib: civilPrayer.day.times.maghrib,
        });

        // The Hijri heading can advance at Maghrib while prayers still use the
        // published timetable for the current civil day.
        const civilHijriRequest = this._api.calendarDay(civilDate).catch(() => null);
        const [hijri, civilHijri] = await Promise.all([
            civilDate === displayDate
                ? civilHijriRequest
                : this._api.calendarDay(displayDate).catch(() => null),
            civilHijriRequest,
        ]);

        const view = buildTodayView({
            now,
            hijri,
            civilHijri,
            prayer: civilPrayer.day,
            meta: civilPrayer.meta,
            city,
            profile,
            convention,
            afterMaghrib,
        });

        if (view.current === null)
            view.current = (
                await this._statusOn(now, city, profile, addDays(civilDate, -1))
            ).current;
        if (view.next === null)
            view.next = (await this._statusOn(now, city, profile, addDays(civilDate, 1))).next;

        return {
            ...view,
            civilDate,
            displayDate,
            tomorrowDate: addDays(displayDate, 1),
            gregorianYear: gregorianYear(displayDate),
        };
    }

    async _statusOn(now, city, profile, date) {
        try {
            const { day } = await this._api.prayerDay(city, profile, date);
            return prayerStatus(now, orderedEvents(day));
        } catch {
            return { current: null, next: null };
        }
    }

    /** Destroy listeners; called when the extension is disabled. */
    destroy() {
        this._unsubscribe?.();
        this._unsubscribe = null;
        this._emitter.clear();
    }
}
