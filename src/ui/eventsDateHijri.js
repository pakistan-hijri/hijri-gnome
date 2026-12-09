/** Add Hijri dates to the clock-menu heading and dated events titles. */
import Pango from 'gi://Pango';
import Gettext from 'gettext';

import { localIsoDate } from '../domain/date.js';

const SEPARATOR = ' · ';
const RELATIVE_TITLES = ['Today', 'Yesterday', 'Tomorrow'].map((title) =>
    Gettext.dgettext('gnome-shell', title),
);

export class EventsDateHijri {
    constructor({
        getDateButton,
        getEventsItem,
        getSelectedDate,
        getPlan,
        now = () => new Date(),
    }) {
        this._getDateButton = getDateButton;
        this._getEventsItem = getEventsItem;
        this._getSelectedDate = getSelectedDate;
        this._getPlan = getPlan;
        this._now = now;
        this._todayDate = null;
        this._todayEntry = null;
        this._headingBase = null;
        this._headingText = null;
        this._originalLayouts = new Map();
        this._eventsBase = null;
        this._eventsText = null;
    }

    update() {
        const plan = this._getPlan();
        const now = this._now();
        const today = localIsoDate(now);
        if (today !== this._todayDate) {
            this._todayDate = today;
            this._todayEntry = null;
        }

        // Keep today's heading when the grid loads a plan for another month.
        this._todayEntry = plan?.days.get(today) ?? this._todayEntry;
        this._updateHeading(formatHijriDate(this._todayEntry));

        const selected = this._getSelectedDate();
        const hijri =
            selected instanceof Date
                ? formatHijriDate(
                      plan?.days.get(localIsoDate(selected)),
                      selected.getFullYear() !== now.getFullYear(),
                  )
                : null;
        this._updateEventsTitle(hijri);
    }

    _updateHeading(hijri) {
        const label = this._getDateButton()?._dateLabel;
        if (!label?.text) return;

        if (label.text !== this._headingText) this._headingBase = label.text;
        this._headingText = hijri === null ? this._headingBase : `${this._headingBase}\n${hijri}`;
        if (hijri !== null) this._allowWrap(label.clutter_text);
        if (label.text !== this._headingText) label.text = this._headingText;
    }

    _updateEventsTitle(hijri) {
        const label = this._getEventsItem()?._title;
        if (!label?.text) return;

        if (label.text !== this._eventsText) this._eventsBase = label.text;
        const base = this._eventsBase;
        this._eventsText =
            hijri === null || RELATIVE_TITLES.includes(base) ? base : `${base}${SEPARATOR}${hijri}`;
        if (this._eventsText !== base) this._allowWrap(label.clutter_text);
        if (label.text !== this._eventsText) label.text = this._eventsText;
    }

    _allowWrap(text) {
        if (!text || this._originalLayouts.has(text)) return;
        this._originalLayouts.set(text, {
            wrap: text.line_wrap,
            wrapMode: text.line_wrap_mode,
            ellipsize: text.ellipsize,
        });
        text.line_wrap = true;
        text.line_wrap_mode = Pango.WrapMode.WORD_CHAR;
        text.ellipsize = Pango.EllipsizeMode.NONE;
    }

    destroy() {
        const dateLabel = this._getDateButton()?._dateLabel;
        if (dateLabel?.text === this._headingText) {
            dateLabel.text = this._headingBase;
        }
        for (const [text, { wrap, wrapMode, ellipsize }] of this._originalLayouts) {
            text.line_wrap = wrap;
            text.line_wrap_mode = wrapMode;
            text.ellipsize = ellipsize;
        }
        this._originalLayouts.clear();

        const title = this._getEventsItem()?._title;
        if (title?.text === this._eventsText) title.text = this._eventsBase;
    }
}

/**
 * `27 Jumada al-Thani` normally, with the Hijri year once the Gregorian year on
 * screen differs from the current one — matching how the shell adds its own year
 * to the heading in that case.
 */
function formatHijriDate(entry, withYear = false) {
    if (!entry) return null;
    const date = `${entry.day} ${entry.monthName.en}`;
    return withYear ? `${date} ${entry.year} AH` : date;
}
