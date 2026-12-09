/**
 * Extension entry point: construct the data client, settings, and service, then
 * mount the clock-menu calendar and date decorations and the optional
 * panel indicator. `disable()` reverses every mount.
 */
import GLib from 'gi://GLib';

import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import { HijriApi } from './src/api/client.js';
import { FileCache } from './src/api/cache.js';
import { SettingsStore } from './src/lib/settings.js';
import { HijriService } from './src/domain/service.js';
import { CalendarPatch } from './src/ui/calendarPatch.js';
import { EventsDateHijri } from './src/ui/eventsDateHijri.js';
import { PanelIndicator, addIndicator, removeIndicator } from './src/ui/panelIndicator.js';
import { cacheDirectory } from './src/config/paths.js';

const REFRESH_SECONDS = 30;

export default class HijriExtension extends Extension {
    enable() {
        this._settings = new SettingsStore(this.getSettings());
        this._cache = new FileCache({
            directory: cacheDirectory(),
            now: () => new Date(),
            disabled: false,
        });
        this._api = new HijriApi({
            cache: this._cache,
            baseUrl: this._settings.baseUrl,
            now: () => new Date(),
        });
        this._service = new HijriService({ api: this._api, settings: this._settings });

        this._calendarPatch = null;
        this._indicator = null;
        this._indicatorPlacement = null;
        this._refreshId = 0;
        this._selectionId = 0;
        this._menuOpenId = 0;
        this._eventsDateId = 0;

        this._serviceUnsubscribe = this._service.onUpdated(() => this._render());
        this._settingsUnsubscribe = this._settings.onChange(() => this._onSettingsChanged());

        if (this._settings.calendarEnabled) this._mountCalendar();
        this._mountIndicator();

        this._service.refresh();
        this._refreshId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, REFRESH_SECONDS, () => {
            this._service.refresh();
            return GLib.SOURCE_CONTINUE;
        });
    }

    disable() {
        if (this._refreshId !== 0) {
            GLib.source_remove(this._refreshId);
            this._refreshId = 0;
        }
        this._unmountIndicator();
        this._unmountCalendar();

        this._settingsUnsubscribe?.();
        this._settingsUnsubscribe = null;
        this._serviceUnsubscribe?.();
        this._serviceUnsubscribe = null;

        this._service?.destroy();
        this._settings?.destroy();
        this._service = null;
        this._settings = null;
        this._api = null;
        this._cache = null;
    }

    _dateMenu() {
        return Main.panel.statusArea.dateMenu ?? null;
    }

    _mountCalendar() {
        const dateMenu = this._dateMenu();
        const calendar = dateMenu?._calendar;
        if (calendar === undefined) return;

        this._calendarPatch = new CalendarPatch({
            calendar,
            api: this._api,
            onMonthChange: () => this._service.refresh(),
            onUpdate: () => this._eventsDate?.update(),
        });

        this._eventsDate = new EventsDateHijri({
            getDateButton: () => this._dateMenu()?._date,
            getEventsItem: () => this._dateMenu()?._eventsItem,
            getSelectedDate: () => calendar._selectedDate,
            getPlan: () => this._calendarPatch?._plan,
        });
        // The shell writes both Gregorian labels itself — on `selected-date-changed`
        // and again when the menu opens — so repaint after it, on an idle callback,
        // rather than racing it.
        this._selectionId = calendar.connect('selected-date-changed', () =>
            this._queueEventsDate(),
        );
        const menu = dateMenu?.menu ?? null;
        this._menuOpenId =
            menu?.connect('open-state-changed', (_menu, isOpen) => {
                if (isOpen) this._queueEventsDate();
            }) ?? 0;
        this._eventsDate.update();
    }

    /** Repaint the date labels once the shell's own writes for this turn are done. */
    _queueEventsDate() {
        if (this._eventsDateId !== 0) return;
        this._eventsDateId = GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
            this._eventsDateId = 0;
            this._eventsDate?.update();
            return GLib.SOURCE_REMOVE;
        });
    }

    _unmountCalendar() {
        if (this._eventsDateId !== 0) {
            GLib.source_remove(this._eventsDateId);
            this._eventsDateId = 0;
        }
        if (this._selectionId !== 0) {
            this._dateMenu()?._calendar?.disconnect(this._selectionId);
            this._selectionId = 0;
        }
        if (this._menuOpenId !== 0) {
            this._dateMenu()?.menu?.disconnect(this._menuOpenId);
            this._menuOpenId = 0;
        }
        this._eventsDate?.destroy();
        this._eventsDate = null;
        this._calendarPatch?.destroy();
        this._calendarPatch = null;
    }

    _mountIndicator() {
        if (!this._settings.panelEnabled) return;
        this._indicator = new PanelIndicator({
            settings: this._settings,
            getView: () => this._service?.today ?? null,
            getFormat: () => this._settings?.timeFormat ?? '12h',
            onOpenPreferences: () => this.openPreferences(),
        });
        this._indicatorPlacement = `${this._settings.panelBox}:${this._settings.panelPosition}`;
        addIndicator(this._indicator, {
            box: this._settings.panelBox,
            position: this._settings.panelPosition,
        });
    }

    _unmountIndicator() {
        if (this._indicator !== null) removeIndicator(this._indicator);
        this._indicator = null;
        this._indicatorPlacement = null;
    }

    _render() {
        this._calendarPatch?.refresh();
        this._indicator?.render();
    }

    _onSettingsChanged() {
        if (this._settings.panelEnabled && this._indicator === null) {
            this._mountIndicator();
        } else if (!this._settings.panelEnabled && this._indicator !== null) {
            this._unmountIndicator();
        } else if (this._indicator !== null) {
            const placement = `${this._settings.panelBox}:${this._settings.panelPosition}`;
            if (placement !== this._indicatorPlacement) {
                this._unmountIndicator();
                this._mountIndicator();
            } else {
                this._indicator.render();
            }
        }

        if (this._settings.calendarEnabled && this._calendarPatch === null) this._mountCalendar();
        else if (!this._settings.calendarEnabled && this._calendarPatch !== null)
            this._unmountCalendar();

        this._service.refresh();
    }
}
