/**
 * Optional top-bar indicator: a configurable label showing the Hijri date and/or
 * the next prayer, plus a dropdown menu with today's prayer list.
 */
import Clutter from 'gi://Clutter';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import { formatTime } from '../render/time.js';
import { panelLabel, panelTooltip } from '../render/panel.js';
import { confidenceLabel } from '../render/text.js';

const ICON_NAME = 'x-office-calendar-symbolic';

export class PanelIndicator {
    /**
     * @param {object} options
     * @param {object} options.settings - SettingsStore
     * @param {Function} options.getView - returns the current today view
     * @param {Function} options.getFormat - returns '12h'|'24h'
     * @param {Function} options.onOpenPreferences
     * @param {() => Date} [options.now]
     */
    constructor({ settings, getView, getFormat, onOpenPreferences, now = () => new Date() }) {
        this._settings = settings;
        this._getView = getView;
        this._getFormat = getFormat;
        this._onOpenPreferences = onOpenPreferences;
        this._now = now;

        this._button = new PanelMenu.Button(0.5, 'Hijri', false);
        this._button.add_style_class_name('hijri-indicator');

        const box = new St.BoxLayout({ style_class: 'hijri-panel-box' });
        this._icon = new St.Icon({
            icon_name: ICON_NAME,
            style_class: 'system-status-icon hijri-panel-icon',
        });
        this._label = new St.Label({
            style_class: 'hijri-panel-label',
            y_align: Clutter.ActorAlign.CENTER,
        });
        box.add_child(this._icon);
        box.add_child(this._label);
        this._button.add_child(box);

        this._buildMenu();
        this._syncIconVisibility();
        this._render();
    }

    get button() {
        return this._button;
    }

    _buildMenu() {
        const menu = this._button.menu;

        this._dateItem = new PopupMenu.PopupMenuItem('', { reactive: false });
        this._dateItem.add_style_class_name('hijri-menu-header');
        menu.addMenuItem(this._dateItem);

        this._contextItem = new PopupMenu.PopupMenuItem('', { reactive: false });
        menu.addMenuItem(this._contextItem);

        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        this._prayerItems = new Map();
        for (const id of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'])
            this._prayerItems.set(id, this._addPrayerRow(id));

        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        const prefs = new PopupMenu.PopupMenuItem('Preferences…');
        prefs.connect('activate', () => {
            menu.close();
            this._onOpenPreferences?.();
        });
        menu.addMenuItem(prefs);
    }

    _addPrayerRow(id) {
        const item = new PopupMenu.PopupMenuItem('', { reactive: false });
        const box = new St.BoxLayout({ x_expand: true, style_class: 'hijri-menu-row' });
        const name = new St.Label({ style_class: 'hijri-menu-name', x_expand: true });
        const time = new St.Label({ style_class: 'hijri-menu-time' });
        box.add_child(name);
        box.add_child(time);
        item.add_child(box);
        this._button.menu.addMenuItem(item);
        return { item, name, time, id };
    }

    _syncIconVisibility() {
        this._icon.visible = this._settings.panelShowIcon;
    }

    /** Repaint the label and menu from the current resolved view. */
    render() {
        this._syncIconVisibility();
        this._render();
    }

    _render() {
        const view = this._getView();
        const format = this._getFormat();
        const content = this._settings.panelContent;
        const countdown = this._settings.panelCountdown;
        const now = this._now();

        this._label.text = panelLabel({ view, content, format, countdown, now });
        this._button.accessible_name = panelTooltip({ view, format });
        this._renderMenu(view, format);
    }

    _renderMenu(view, format) {
        if (view === null) {
            this._dateItem.label.text = 'Hijri date unavailable';
            this._contextItem.visible = false;
            for (const row of this._prayerItems.values()) row.item.visible = false;
            return;
        }

        this._contextItem.visible = true;

        this._dateItem.label.text = `${view.hijri.day} ${view.hijri.monthName.en} ${view.hijri.year} AH`;
        this._contextItem.label.text =
            `${view.city} · ${confidenceLabel(view.hijri.confidence)}` +
            (view.ramadan ? ' · Ramadan' : '');

        const nextId = view.next?.id ?? null;
        for (const event of view.prayers) {
            const row = this._prayerItems.get(event.id);
            if (row === undefined) continue;
            row.item.visible = true;
            row.name.text = event.label;
            row.time.text = formatTime(event.at, format);
            row.name.remove_style_class_name('hijri-menu-next');
            if (event.id === nextId) {
                row.name.add_style_class_name('hijri-menu-next');
                row.name.text = `${event.label}  ▸`;
            }
        }
    }

    /** Remove the indicator from the panel and destroy its widgets. */
    destroy() {
        this._button?.destroy();
        this._button = null;
    }
}

/** Add an indicator to the panel at the configured box and position. */
export function addIndicator(indicator, { box, position }) {
    Main.panel.addToStatusArea('hijri-indicator', indicator.button, position, box);
}

/** Remove a previously added indicator from the panel. */
export function removeIndicator(indicator) {
    indicator.destroy();
}
