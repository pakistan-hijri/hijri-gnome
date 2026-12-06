/**
 * Preferences window entry point. Builds the Adw pages and wires live settings
 * bindings; changes apply immediately to the running extension.
 */
import Adw from 'gi://Adw?version=1';

import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import { HijriApi } from './src/api/client.js';
import { FileCache } from './src/api/cache.js';
import { cacheDirectory } from './src/config/paths.js';

import { buildLocationGroup } from './src/ui/prefs/location.js';
import { buildCalendarGroup } from './src/ui/prefs/calendar.js';
import { buildPanelGroup } from './src/ui/prefs/panel.js';
import { buildDisplayGroup } from './src/ui/prefs/display.js';
import { buildAboutGroup } from './src/ui/prefs/about.js';

export default class HijriPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: 'Hijri',
            icon_name: 'x-office-calendar-symbolic',
        });
        window.add(page);

        const location = buildLocationGroup(settings);
        const calendar = buildCalendarGroup(settings);
        const panel = buildPanelGroup(settings);
        const display = buildDisplayGroup(settings);
        const about = buildAboutGroup(settings, window);

        page.add(location.group);
        page.add(calendar.group);
        page.add(panel.group);
        page.add(display.group);
        page.add(about.group);

        window.set_default_size(560, 720);

        const api = new HijriApi({
            cache: new FileCache({
                directory: cacheDirectory(),
                now: () => new Date(),
            }),
            baseUrl: settings.get_string('api-base-url'),
            now: () => new Date(),
        });

        api.cities()
            .then((cities) => location.setCities(cities))
            .catch(() => {
                /* keep the offline fallback list */
            });

        api.index()
            .then((index) => {
                const through = index.confirmedThrough ?? 'unknown';
                display.setCoverage(
                    `Published through ${through} · ${index.confirmedDays ?? 0} confirmed days`,
                );
            })
            .catch(() => display.setCoverage('Unavailable; using cached data'));

        window.connect('close-request', () => {
            location.destroy();
            calendar.destroy();
            panel.destroy();
            display.destroy();
            about.destroy();
            return false;
        });
    }
}
