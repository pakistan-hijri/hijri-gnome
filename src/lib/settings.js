/**
 * Thin Gio.Settings wrapper that normalizes external vocabularies and emits one
 * `changed` event, so the UI reacts to settings without knowing key names.
 */
import { Emitter } from './emitter.js';
import {
    normalizeCity,
    normalizeProfile,
    normalizeConvention,
    normalizeTimeFormat,
    normalizePanelBox,
    normalizePanelContent,
    DEFAULTS,
} from '../config/schema.js';

export class SettingsStore {
    /** @param {Gio.Settings} settings */
    constructor(settings) {
        this._settings = settings;
        this._emitter = new Emitter();
        this._handler = settings.connect('changed', (_settings, key) => {
            this._emitter.emit('changed', key);
        });
    }

    /** Subscribe to any settings change; returns an unsubscribe function. */
    onChange(handler) {
        return this._emitter.on('changed', handler);
    }

    get city() {
        return normalizeCity(this._settings.get_string('city'));
    }

    get profile() {
        return normalizeProfile(this._settings.get_string('profile'));
    }

    get convention() {
        return normalizeConvention(this._settings.get_string('convention'));
    }

    get timeFormat() {
        return normalizeTimeFormat(this._settings.get_string('time-format'));
    }

    get baseUrl() {
        const value = this._settings.get_string('api-base-url').trim();
        return value === '' ? DEFAULTS['api-base-url'] : value;
    }

    get calendarEnabled() {
        return this._settings.get_boolean('calendar-enabled');
    }

    get detailsRowEnabled() {
        return this._settings.get_boolean('details-row-enabled');
    }

    get panelEnabled() {
        return this._settings.get_boolean('panel-enabled');
    }

    get panelBox() {
        return normalizePanelBox(this._settings.get_string('panel-box'));
    }

    get panelPosition() {
        return Math.max(0, this._settings.get_int('panel-position'));
    }

    get panelContent() {
        return normalizePanelContent(this._settings.get_string('panel-content'));
    }

    get panelShowIcon() {
        return this._settings.get_boolean('panel-show-icon');
    }

    get panelCountdown() {
        return this._settings.get_boolean('panel-countdown');
    }

    destroy() {
        if (this._handler !== 0) {
            this._settings.disconnect(this._handler);
            this._handler = 0;
        }
        this._emitter.clear();
    }
}
