/**
 * Extension entry point: construct the data client, settings, and service, then
 * mount the calendar decoration, the clock-menu details row, and the optional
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
import { HijriSection } from './src/ui/hijriSection.js';
import { PanelIndicator, addIndicator, removeIndicator } from './src/ui/panelIndicator.js';
import { cacheDirectory } from './src/config/paths.js';

const REFRESH_SECONDS = 60;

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
        this._section = null;
        this._indicator = null;
        this._indicatorPlacement = null;
        this._refreshId = 0;

        this._serviceUnsubscribe = this._service.onUpdated(() => this._render());
        this._settingsUnsubscribe = this._settings.onChange(() => this._onSettingsChanged());

        this._mountCalendar();
        this._mountSection();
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
        this._unmountSection();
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
        });
    }

    _unmountCalendar() {
        this._calendarPatch?.destroy();
        this._calendarPatch = null;
    }

    _mountSection() {
        const displaysBox = this._dateMenu()?._displaysSection?.child;
        if (displaysBox === undefined || displaysBox === null) return;
        this._section = new HijriSection({
            host: displaysBox,
            getView: () => this._service?.today ?? null,
            getFormat: () => this._settings?.timeFormat ?? '12h',
        });
    }

    _unmountSection() {
        this._section?.destroy();
        this._section = null;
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
        this._section?.render();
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

        if (this._settings.detailsRowEnabled && this._section === null) this._mountSection();
        else if (!this._settings.detailsRowEnabled && this._section !== null)
            this._unmountSection();

        if (this._settings.calendarEnabled && this._calendarPatch === null) this._mountCalendar();
        else if (!this._settings.calendarEnabled && this._calendarPatch !== null)
            this._unmountCalendar();

        this._service.refresh();
    }
}
