/**
 * Location preferences: city and prayer profile pickers, plus the calculation
 * disclaimer. Cities come from hijri-api with an offline fallback; when the live
 * list arrives the city picker is re-bound in place.
 */
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';

import { KNOWN_CITIES, PROFILE_IDS } from '../../config/schema.js';
import { PROFILE_LABELS } from '../../domain/profiles.js';
import { indexOfValue } from './choices.js';
import { cityLabel } from '../../domain/cities.js';

export function buildLocationGroup(settings, initialCities = KNOWN_CITIES) {
    const group = new Adw.PreferencesGroup({
        title: 'Location',
        description: 'Where and how prayer times are calculated.',
    });

    const cityRow = new Adw.ComboRow({ title: 'City' });
    group.add(cityRow);

    const profileRow = new Adw.ComboRow({ title: 'Prayer profile' });
    group.add(profileRow);

    const disclaimer = new Adw.ActionRow({
        title: 'Calculated times',
        subtitle:
            'Times are calculated, not observed. Your local mosque or imambargah is the final authority.',
    });
    disclaimer.add_css_class('property');
    group.add(disclaimer);

    let cities = initialCities;
    let ids = [];
    let cityHandler = 0;
    let citySettingsHandler = 0;

    function bindCity() {
        if (cityHandler !== 0) cityRow.disconnect(cityHandler);
        if (citySettingsHandler !== 0) settings.disconnect(citySettingsHandler);

        ids = cities.map((city) => city.id);
        cityRow.model = Gtk.StringList.new(cities.map(cityLabel));
        cityRow.selected = indexOfValue(ids, settings.get_string('city'));

        cityHandler = cityRow.connect('notify::selected', () => {
            const value = ids[cityRow.selected];
            if (value !== undefined && settings.get_string('city') !== value)
                settings.set_string('city', value);
        });
        citySettingsHandler = settings.connect('changed::city', () => {
            const index = indexOfValue(ids, settings.get_string('city'));
            if (cityRow.selected !== index) cityRow.selected = index;
        });
    }

    bindCity();

    const profileHandler = profileRow.connect('notify::selected', () => {
        const value = PROFILE_IDS[profileRow.selected];
        if (value !== undefined && settings.get_string('profile') !== value)
            settings.set_string('profile', value);
    });
    profileRow.model = Gtk.StringList.new(PROFILE_IDS.map((id) => PROFILE_LABELS[id]));
    profileRow.selected = Math.max(0, PROFILE_IDS.indexOf(settings.get_string('profile')));
    const profileSettingsHandler = settings.connect('changed::profile', () => {
        const index = Math.max(0, PROFILE_IDS.indexOf(settings.get_string('profile')));
        if (profileRow.selected !== index) profileRow.selected = index;
    });

    return {
        group,
        /** Replace the city list, e.g. with the live list from the API. */
        setCities(next) {
            if (next === null || next.length === 0) return;
            cities = next;
            bindCity();
        },
        destroy() {
            if (cityHandler !== 0) cityRow.disconnect(cityHandler);
            if (citySettingsHandler !== 0) settings.disconnect(citySettingsHandler);
            if (profileHandler !== 0) profileRow.disconnect(profileHandler);
            if (profileSettingsHandler !== 0) settings.disconnect(profileSettingsHandler);
        },
    };
}
