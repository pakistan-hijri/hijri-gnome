/** Exercise the prayer modes and timetable with real GNOME panel actors. */
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import { buildTodayView } from './src/domain/view.js';
import { addIndicator, PanelIndicator, removeIndicator } from './src/ui/panelIndicator.js';

export async function checkPanel(settings, nextIdle) {
    const now = new Date('2026-12-06T16:19:00+05:00');
    const times = {
        fajr: '05:28',
        sunrise: '06:47',
        dhuhr: '12:16',
        asr: '16:09',
        maghrib: '17:45',
        isha: '19:04',
    };
    const view = buildTodayView({
        now,
        hijri: null,
        prayer: {
            times: Object.fromEntries(
                Object.entries(times).map(([name, time]) => [name, `2026-12-06T${time}:00+05:00`]),
            ),
        },
        meta: { cityName: 'Karachi', profileLabel: 'Sunni (Hanafi)' },
    });
    const options = {
        panelContent: settings.get_string('panel-content'),
        panelCountdown: settings.get_boolean('panel-countdown'),
        panelShowIcon: settings.get_boolean('panel-show-icon'),
    };
    const indicator = new PanelIndicator({
        settings: options,
        getView: () => view,
        getFormat: () => '12h',
        now: () => now,
    });
    addIndicator(indicator, { box: 'right', position: 0 });
    try {
        if (indicator._label.text !== 'Asr · Maghrib in 1h 26m')
            throw new Error(`Unexpected default prayer label: ${indicator._label.text}`);
        indicator.button.menu.open();
        await nextIdle();
        if (
            !indicator.button.menu.isOpen ||
            indicator._prayerItems.get('asr').name.text !== 'Asr · Now' ||
            indicator._prayerItems.get('maghrib').name.text !== 'Maghrib · Next'
        ) {
            throw new Error('The timetable must identify Asr as current and Maghrib as next');
        }
        options.panelContent = 'current';
        indicator.render();
        if (indicator._label.text !== 'Asr') throw new Error('Current-only mode should show Asr');

        options.panelContent = 'next';
        options.panelCountdown = false;
        indicator.render();
        if (indicator._label.text !== 'Maghrib 5:45 PM')
            throw new Error('Next-only mode should show the named prayer and scheduled time');
    } finally {
        indicator.button.menu.close();
        await nextIdle();
        removeIndicator(indicator);
    }
    if (Main.panel.statusArea['hijri-indicator']) throw new Error('The indicator was not removed');
}
