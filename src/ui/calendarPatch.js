/** Decorate the GNOME Shell calendar's existing header and day labels. */
import Clutter from 'gi://Clutter';

import { InjectionManager } from 'resource:///org/gnome/shell/extensions/extension.js';

import { buildHijriMonth, calendarYearsForMonth, hijriHeaderLabel } from '../domain/calendar.js';
import { gregorianMonth, gregorianYear, localIsoDate } from '../domain/date.js';

/** Escape the few characters Pango markup treats specially. */
function escapeMarkup(text) {
    return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export class CalendarPatch {
    /**
     * @param {object} options
     * @param {object} options.calendar - the shell Calendar instance
     * @param {object} options.api - HijriApi
     * @param {() => Date} [options.now]
     * @param {() => void} [options.onMonthChange]
     * @param {() => void} [options.onUpdate]
     */
    constructor({ calendar, api, now = () => new Date(), onMonthChange, onUpdate }) {
        this._calendar = calendar;
        this._api = api;
        this._now = now;
        this._onMonthChange = onMonthChange;
        this._onUpdateCallback = onUpdate;
        this._plan = null;
        this._originalDayLabels = new WeakMap();
        this._baseLabel = '';
        this._visibleMonth = null;
        this._generation = 0;
        this._destroyed = false;
        this._injections = new InjectionManager();
        this._originalClip = calendar.clip_to_allocation;

        // Month animations can translate day buttons beyond the grid's edges.
        calendar.clip_to_allocation = true;

        const patch = this;
        if (typeof calendar._update === 'function') {
            this._injections.overrideMethod(
                calendar,
                '_update',
                (original) =>
                    function (...args) {
                        const result = original.apply(this, args);
                        patch._onUpdate();
                        return result;
                    },
            );
        }

        if (typeof calendar._rebuildCalendar === 'function') {
            this._injections.overrideMethod(
                calendar,
                '_rebuildCalendar',
                (original) =>
                    function (...args) {
                        const result = original.apply(this, args);
                        patch._apply();
                        return result;
                    },
            );
        }

        this.refresh();
    }

    /** Re-resolve the visible month and repaint. Safe on timer and settings change. */
    refresh() {
        this._generation += 1;
        const generation = this._generation;
        const date = this._visibleDate();
        const year = gregorianYear(date);
        const month = gregorianMonth(date);

        this._resolve(year, month).then((plan) => {
            if (this._destroyed || generation !== this._generation) return;
            this._plan = plan;
            this._apply();
            // The plan arrives after the first update, so the date labels are
            // repainted here rather than only on the shell's next update.
            this._onUpdateCallback?.();
        });
    }

    async _resolve(year, month) {
        let publishedYears = [];
        try {
            publishedYears = (await this._api.index()).hijriYears;
        } catch {
            publishedYears = [];
        }
        const years = calendarYearsForMonth({ year, month, publishedYears });
        const files = [];
        for (const hijriYear of years) {
            try {
                files.push(await this._api.calendarYear(hijriYear));
            } catch {
                // An unpublished year file is skipped; those cells stay bare.
            }
        }
        return buildHijriMonth({ year, month, yearFiles: files });
    }

    _visibleDate() {
        const selected = this._calendar._selectedDate;
        return localIsoDate(selected instanceof Date ? selected : this._now());
    }

    _onUpdate() {
        this._captureBaseLabel();
        this._maybeRefreshForMonth();
        this._apply();
        this._onUpdateCallback?.();
    }

    _captureBaseLabel() {
        const monthLabel = this._calendar._monthLabel;
        if (monthLabel !== undefined) this._baseLabel = String(monthLabel.text).split('\n')[0];
    }

    _maybeRefreshForMonth() {
        const date = this._visibleDate();
        const monthKey = `${gregorianYear(date)}-${gregorianMonth(date)}`;
        if (monthKey === this._visibleMonth) return;
        this._visibleMonth = monthKey;
        this._onMonthChange?.();
        this.refresh();
    }

    _apply() {
        const calendar = this._calendar;
        if (!Array.isArray(calendar._buttons) || this._plan === null) return;

        // The grid maps before its buttons. Prepare their layout while the menu
        // is hidden and let St style the attached labels when they map.
        for (const button of calendar._buttons) {
            if (!(button._date instanceof Date)) continue;
            const entry = this._plan.days.get(localIsoDate(button._date));
            this._decorateCell(button, entry);
        }

        this._applyHeader();
    }

    _decorateCell(button, entry) {
        const label = button.get_child();
        if (!(label instanceof Clutter.Text)) return;
        if (entry === undefined) {
            this._restoreCell(label);
            return;
        }

        if (!this._originalDayLabels.has(label)) {
            if (label.use_markup) return;
            this._originalDayLabels.set(label, label.text);
        }
        const gregorian = this._originalDayLabels.get(label);
        // St.Button applies theme colours and fonts to its direct text child.
        label.set_markup(
            `${escapeMarkup(gregorian)}\n<span size="65%" weight="normal">${entry.day}</span>`,
        );
    }

    _restoreCell(label) {
        if (!this._originalDayLabels.has(label)) return;
        label.use_markup = false;
        label.text = this._originalDayLabels.get(label);
        this._originalDayLabels.delete(label);
    }

    _applyHeader() {
        const monthLabel = this._calendar._monthLabel;
        if (monthLabel?.clutter_text === undefined) return;

        const base = this._baseLabel || String(monthLabel.text).split('\n')[0];
        if (this._plan === null || this._plan.headerHijri === null) {
            monthLabel.text = base;
            return;
        }

        const year = this._plan.headerHijri.year;
        const hijriLine =
            this._plan.monthNames.length > 1
                ? `${this._plan.monthNames[0].en} – ${this._plan.monthNames[1].en} ${year}`
                : hijriHeaderLabel(this._plan.headerHijri);

        monthLabel.clutter_text.set_markup(
            `${escapeMarkup(base)}\n<span size="smaller" alpha="70%">${escapeMarkup(hijriLine)}</span>`,
        );
    }

    /** Restore the shell's original calendar and remove every decoration. */
    destroy() {
        this._destroyed = true;
        const calendar = this._calendar;

        calendar.clip_to_allocation = this._originalClip;
        this._injections.clear();
        this._injections = null;

        for (const button of calendar._buttons ?? []) this._restoreCell(button.get_child());

        if (calendar._monthLabel !== undefined)
            calendar._monthLabel.text = String(calendar._monthLabel.text).split('\n')[0];
    }
}
