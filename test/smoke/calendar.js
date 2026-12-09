/** Checks first-open decoration, month navigation, and cleanup in a real shell. */
import GLib from 'gi://GLib';
import Gettext from 'gettext';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import HijriExtension from './hijri-extension.js';
import { checkPanel } from './panel-smoke.js';
import { localIsoDate } from './src/domain/date.js';

function nextIdle() {
    return new Promise((resolve) => {
        GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            resolve();
            return GLib.SOURCE_REMOVE;
        });
    });
}

export default class SmokeExtension extends HijriExtension {
    enable() {
        const dateMenu = Main.panel.statusArea.dateMenu;
        const calendar = dateMenu._calendar;
        const originalClip = calendar.clip_to_allocation;
        super.enable();
        this._checkCalendar(dateMenu, originalClip)
            .then(() => checkPanel(this.getSettings(), nextIdle))
            .then(
                () => console.log('EXTENSION SMOKE PASS'),
                (error) => console.error(`EXTENSION SMOKE FAIL\n${error.message}\n${error.stack}`),
            );
    }

    async _checkCalendar({ menu, _calendar: calendar, _date, _eventsItem }, originalClip) {
        const today = calendar._selectedDate;
        const nearToday = (offset) =>
            new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
        const cases = [
            { date: today, day: 3, relative: 'Today' },
            { date: nearToday(-1), day: 2, relative: 'Yesterday' },
            { date: nearToday(1), day: 4, relative: 'Tomorrow' },
            { date: nearToday(today.getMonth() === 11 ? -3 : 3), day: 6 },
            { date: new Date(today.getFullYear() + 1, 0, 15), day: 15 },
        ];
        const days = {};
        const year = 1448;
        for (const { date, day } of cases) {
            days[localIsoDate(date)] = {
                day,
                month: 1,
                year,
                monthName: { en: 'Jumada al-Thani' },
                confidence: 'confirmed',
            };
        }
        this._calendarPatch._api = {
            index: async () => ({ hijriYears: [year] }),
            calendarYear: async () => ({ days }),
        };
        this._calendarPatch.refresh();
        await nextIdle();

        const failures = [];
        for (const { date, day, relative } of cases) {
            if (date === today) menu.open();
            else calendar.setDate(date);
            await nextIdle();

            const cell = calendar._buttons.find(
                (button) => localIsoDate(button._date) === localIsoDate(date),
            );
            const label = cell.get_child();
            if (!label.text?.endsWith(`\n${day}`) || label.get_layout().get_line_count() !== 2) {
                failures.push(
                    date === today
                        ? 'First open lacks the Hijri day'
                        : 'Selection lacks the Hijri day',
                );
            }

            const heading = _date._dateLabel.clutter_text;
            if (
                !heading.text.endsWith('\n3 Jumada al-Thani') ||
                heading.get_layout().is_ellipsized()
            ) {
                failures.push(
                    `Today's heading is incomplete after selecting ${relative ?? 'a date'}`,
                );
            }
            const eventsTitle = _eventsItem._title.clutter_text;
            if (relative) {
                if (eventsTitle.text !== Gettext.dgettext('gnome-shell', relative))
                    failures.push(`The events title should only say ${relative}`);
            } else {
                const yearSuffix = date.getFullYear() === today.getFullYear() ? '' : ` ${year} AH`;
                if (
                    !eventsTitle.text.endsWith(` · ${day} Jumada al-Thani${yearSuffix}`) ||
                    eventsTitle.get_layout().is_ellipsized()
                ) {
                    failures.push('The explicit events title should show both dates in full');
                }
            }
        }

        if (!calendar.clip_to_allocation) failures.push('Animated day cells can escape the grid');

        this._unmountCalendar();
        if (calendar.clip_to_allocation !== originalClip)
            failures.push('Calendar clipping was not restored');
        if (calendar._buttons.some((button) => button.get_child().text?.includes('\n')))
            failures.push('Hijri day labels were not removed');
        if (_date._dateLabel.text.includes('\n') || _eventsItem._title.text.includes(' · '))
            failures.push('Hijri dates were not removed from the clock-menu headings');
        menu.close();

        if (failures.length > 0) throw new Error(failures.join('\n'));
    }
}
