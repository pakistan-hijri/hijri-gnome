/**
 * Calendar preferences: toggle the Hijri annotation and details row, and choose
 * the day-boundary convention.
 */
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';

import { CONVENTIONS } from '../../config/schema.js';
import { indexOfValue } from './choices.js';

const CONVENTION_LABELS = {
    'after-maghrib': 'After Maghrib (Islamic day)',
    midnight: 'At midnight (civil day)',
};

export function buildCalendarGroup(settings) {
    const group = new Adw.PreferencesGroup({
        title: 'Calendar',
        description: 'What the clock-menu calendar shows.',
    });

    const annotate = new Adw.SwitchRow({
        title: 'Hijri calendar',
        subtitle: 'Show the Hijri month in the header and the Hijri day in each cell',
    });
    settings.bind('calendar-enabled', annotate, 'active', 0);
    group.add(annotate);

    const detailsRow = new Adw.SwitchRow({
        title: 'Hijri details row',
        subtitle: 'Show today\u2019s Hijri date and Ramadan Sehri/Iftar in the clock menu',
    });
    settings.bind('details-row-enabled', detailsRow, 'active', 0);
    group.add(detailsRow);

    const convention = new Adw.ComboRow({
        title: 'Day changes',
        subtitle: 'When the Islamic date advances',
    });
    convention.model = Gtk.StringList.new(CONVENTIONS.map((id) => CONVENTION_LABELS[id]));
    convention.selected = indexOfValue(CONVENTIONS, settings.get_string('convention'));

    const handler = convention.connect('notify::selected', () => {
        const value = CONVENTIONS[convention.selected] ?? CONVENTIONS[0];
        if (settings.get_string('convention') !== value) settings.set_string('convention', value);
    });
    const settingsHandler = settings.connect('changed::convention', () => {
        const index = indexOfValue(CONVENTIONS, settings.get_string('convention'));
        if (convention.selected !== index) convention.selected = index;
    });
    group.add(convention);

    return {
        group,
        destroy() {
            convention.disconnect(handler);
            settings.disconnect(settingsHandler);
        },
    };
}
