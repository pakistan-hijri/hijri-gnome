/**
 * Settings vocabulary, defaults, and validation.
 *
 * The vocabulary mirrors the API contract but is validated here in code rather
 * than as GSettings `<choices>`, so an API change cannot make the schema fail to
 * load; an unknown stored value simply falls back to its default.
 */
import { PROFILE_IDS, isProfileId } from '../domain/profiles.js';
import { KNOWN_CITIES, isCityId } from '../domain/cities.js';

export const DEFAULT_BASE_URL = 'https://pakistan-hijri.github.io/hijri-api';

export const CONVENTIONS = ['after-maghrib', 'midnight'];
export const TIME_FORMATS = ['12h', '24h'];
export const PANEL_BOXES = ['left', 'center', 'right'];
export const PANEL_CONTENTS = ['current-next', 'current', 'next', 'date', 'both'];

export const DEFAULTS = {
    city: 'karachi',
    profile: 'sunni_hanafi',
    convention: 'after-maghrib',
    'time-format': '12h',
    'api-base-url': DEFAULT_BASE_URL,
    'calendar-enabled': true,
    'panel-enabled': false,
    'panel-box': 'right',
    'panel-position': 0,
    'panel-content': 'current-next',
    'panel-show-icon': true,
    'panel-countdown': true,
};

export function normalizeCity(value) {
    return isCityId(value) ? value : DEFAULTS.city;
}

export function normalizeProfile(value) {
    return isProfileId(value) ? value : DEFAULTS.profile;
}

export function normalizeConvention(value) {
    return CONVENTIONS.includes(value) ? value : DEFAULTS.convention;
}

export function normalizeTimeFormat(value) {
    return TIME_FORMATS.includes(value) ? value : DEFAULTS['time-format'];
}

export function normalizePanelBox(value) {
    return PANEL_BOXES.includes(value) ? value : DEFAULTS['panel-box'];
}

export function normalizePanelContent(value) {
    return PANEL_CONTENTS.includes(value) ? value : DEFAULTS['panel-content'];
}

export { PROFILE_IDS, KNOWN_CITIES };
