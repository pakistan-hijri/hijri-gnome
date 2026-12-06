/**
 * Display preferences: time format and the data-coverage row.
 */
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';

import { TIME_FORMATS } from '../../config/schema.js';
import { indexOfValue } from './choices.js';

const TIME_LABELS = {
    '12h': '12-hour (1:30 PM)',
    '24h': '24-hour (13:30)',
};

export function buildDisplayGroup(settings) {
    const group = new Adw.PreferencesGroup({ title: 'Display' });

    const timeFormat = new Adw.ComboRow({ title: 'Time format' });
    timeFormat.model = Gtk.StringList.new(TIME_FORMATS.map((id) => TIME_LABELS[id]));
    timeFormat.selected = indexOfValue(TIME_FORMATS, settings.get_string('time-format'));

    const handler = timeFormat.connect('notify::selected', () => {
        const value = TIME_FORMATS[timeFormat.selected] ?? TIME_FORMATS[0];
        if (settings.get_string('time-format') !== value) settings.set_string('time-format', value);
    });
    const settingsHandler = settings.connect('changed::time-format', () => {
        const index = indexOfValue(TIME_FORMATS, settings.get_string('time-format'));
        if (timeFormat.selected !== index) timeFormat.selected = index;
    });
    group.add(timeFormat);

    const coverage = new Adw.ActionRow({
        title: 'Data coverage',
        subtitle: 'Checking\u2026',
    });
    group.add(coverage);

    return {
        group,
        setCoverage(text) {
            coverage.subtitle = text;
        },
        destroy() {
            timeFormat.disconnect(handler);
            settings.disconnect(settingsHandler);
        },
    };
}
