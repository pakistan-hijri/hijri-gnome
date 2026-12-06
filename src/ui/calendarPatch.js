/**
 * Decorate the GNOME Shell clock-menu calendar in place: a Hijri header line
 * and a Hijri day number in each Gregorian cell.
 *
 * The shell builds a grid of `St.Button` cells, each with a `Clutter.Text`
 * label and a `_date`. We wrap that label in a vertical box with a second,
 * smaller label and re-apply after the shell rebuilds its cells. Nothing is
 * replaced, so event highlighting, keyboard navigation, and theming are intact.
 */
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';

import { buildHijriMonth, calendarYearsForMonth, hijriHeaderLabel } from '../domain/calendar.js';
import { gregorianMonth, gregorianYear } from '../domain/date.js';

/** ISO date for a shell cell Date, in local time, matching the grid. */
function cellDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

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
     */
    constructor({ calendar, api, now = () => new Date(), onMonthChange }) {
        this._calendar = calendar;
        this._api = api;
        this._now = now;
        this._onMonthChange = onMonthChange;
        this._plan = null;
        this._baseLabel = '';
        this._visibleMonth = null;
        this._generation = 0;
        this._destroyed = false;
        this._origUpdate = calendar._update;
        this._origRebuild = calendar._rebuildCalendar;

        if (typeof this._origUpdate === 'function')
            calendar._update = (...args) => this._onUpdate(...args);
        if (typeof this._origRebuild === 'function')
            calendar._rebuildCalendar = (...args) => this._onRebuild(...args);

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
        return cellDate(selected instanceof Date ? selected : this._now());
    }

    _onUpdate(...args) {
        const result = this._origUpdate?.apply(this._calendar, args);
        this._captureBaseLabel();
        this._maybeRefreshForMonth();
        this._apply();
        return result;
    }

    _onRebuild(...args) {
        const result = this._origRebuild?.apply(this._calendar, args);
        this._apply();
        return result;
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

        for (const button of calendar._buttons) {
            if (!(button._date instanceof Date)) continue;
            const entry = this._plan.days.get(cellDate(button._date));
            this._decorateCell(button, entry);
        }

        this._applyHeader();
    }

    _decorateCell(button, entry) {
        if (button._hijriBox === undefined) {
            const original = button.get_child();
            if (original === null) return;

            const box = new St.BoxLayout({
                orientation: Clutter.Orientation.VERTICAL,
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER,
            });
            original.get_parent()?.remove_child(original);
            box.add_child(original);

            const hijriLabel = new St.Label({
                style_class: 'hijri-cell-day',
                x_align: Clutter.ActorAlign.CENTER,
            });
            hijriLabel.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
            box.add_child(hijriLabel);

            button.set_child(box);
            button.add_style_class_name('hijri-cell');
            button._hijriBox = box;
            button._hijriOriginal = original;
            button._hijriLabel = hijriLabel;
        }

        const label = button._hijriLabel;
        if (entry === undefined) {
            label.text = '';
            label.visible = false;
            button.remove_style_class_name('hijri-cell-covered');
        } else {
            label.text = String(entry.day);
            label.visible = true;
            button.add_style_class_name('hijri-cell-covered');
        }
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
        if (typeof this._origUpdate === 'function') calendar._update = this._origUpdate;
        if (typeof this._origRebuild === 'function') calendar._rebuildCalendar = this._origRebuild;

        for (const button of calendar._buttons ?? []) {
            if (button._hijriBox === undefined) continue;
            const original = button._hijriOriginal;
            if (original !== null && original !== undefined) {
                original.get_parent()?.remove_child(original);
                button.set_child(original);
            }
            button.remove_style_class_name('hijri-cell');
            button.remove_style_class_name('hijri-cell-covered');
            button._hijriBox = undefined;
            button._hijriLabel = undefined;
            button._hijriOriginal = undefined;
        }

        if (calendar._monthLabel !== undefined)
            calendar._monthLabel.text = String(calendar._monthLabel.text).split('\n')[0];
    }
}
