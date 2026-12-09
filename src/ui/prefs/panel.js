/**
 * Panel preferences: enable the indicator and choose its content, placement,
 * icon, and countdown.
 */
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';

import { PANEL_BOXES, PANEL_CONTENTS } from '../../config/schema.js';
import { indexOfValue } from './choices.js';

const CONTENT_LABELS = {
    'current-next': 'Current and next prayer',
    current: 'Current prayer',
    date: 'Hijri date',
    next: 'Next prayer',
    both: 'Date and next prayer',
};

const BOX_LABELS = {
    left: 'Left',
    center: 'Center',
    right: 'Right',
};

export function buildPanelGroup(settings) {
    const group = new Adw.PreferencesGroup({
        title: 'Top-bar indicator',
        description: 'An optional Hijri date and prayer indicator, independent of the clock.',
    });

    const enabled = new Adw.SwitchRow({
        title: 'Show indicator',
        subtitle: 'Add a Hijri date and prayer indicator to the top bar',
    });
    settings.bind('panel-enabled', enabled, 'active', 0);
    group.add(enabled);

    const content = new Adw.ComboRow({ title: 'Show' });
    content.model = Gtk.StringList.new(PANEL_CONTENTS.map((id) => CONTENT_LABELS[id]));
    content.selected = indexOfValue(PANEL_CONTENTS, settings.get_string('panel-content'));
    const contentHandler = bindString(settings, 'panel-content', PANEL_CONTENTS, content);
    group.add(content);

    const box = new Adw.ComboRow({ title: 'Panel box' });
    box.model = Gtk.StringList.new(PANEL_BOXES.map((id) => BOX_LABELS[id]));
    box.selected = indexOfValue(PANEL_BOXES, settings.get_string('panel-box'));
    const boxHandler = bindString(settings, 'panel-box', PANEL_BOXES, box);
    group.add(box);

    const position = new Adw.SpinRow({
        title: 'Position',
        subtitle: 'Order within the chosen panel box (0 is first)',
        adjustment: new Gtk.Adjustment({
            lower: 0,
            upper: 20,
            step_increment: 1,
            page_increment: 1,
        }),
    });
    settings.bind('panel-position', position, 'value', 0);
    group.add(position);

    const icon = new Adw.SwitchRow({
        title: 'Show icon',
        subtitle: 'Show a calendar icon before the text',
    });
    settings.bind('panel-show-icon', icon, 'active', 0);
    group.add(icon);

    const countdown = new Adw.SwitchRow({
        title: 'Show countdown',
        subtitle: 'Append time remaining when the next prayer is within 12 hours',
    });
    settings.bind('panel-countdown', countdown, 'active', 0);
    group.add(countdown);

    return {
        group,
        destroy() {
            contentHandler();
            boxHandler();
        },
    };
}

function bindString(settings, key, values, row) {
    const handler = row.connect('notify::selected', () => {
        const value = values[row.selected] ?? values[0];
        if (settings.get_string(key) !== value) settings.set_string(key, value);
    });
    const settingsHandler = settings.connect(`changed::${key}`, () => {
        const index = indexOfValue(values, settings.get_string(key));
        if (row.selected !== index) row.selected = index;
    });
    return () => {
        row.disconnect(handler);
        settings.disconnect(settingsHandler);
    };
}
