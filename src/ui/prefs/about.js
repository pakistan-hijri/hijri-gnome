/**
 * About preferences: data provenance, license, and reset-to-defaults.
 */
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';

const API_URL = 'https://github.com/pakistan-hijri/hijri-api';
const REPO_URL = 'https://github.com/pakistan-hijri/hijri-gnome';

export function buildAboutGroup(settings, window) {
    const group = new Adw.PreferencesGroup({ title: 'About' });

    const source = new Adw.ActionRow({
        title: 'Data source',
        subtitle: 'hijri-api: Pakistan\u2019s verified, auditable Hijri archive',
    });
    const sourceButton = new Gtk.LinkButton({
        uri: API_URL,
        label: 'Open',
        valign: Gtk.Align.CENTER,
    });
    source.add_suffix(sourceButton);
    group.add(source);

    const project = new Adw.ActionRow({
        title: 'Project',
        subtitle: 'hijri-gnome on GitHub',
    });
    const projectButton = new Gtk.LinkButton({
        uri: REPO_URL,
        label: 'Open',
        valign: Gtk.Align.CENTER,
    });
    project.add_suffix(projectButton);
    group.add(project);

    const license = new Adw.ActionRow({
        title: 'License',
        subtitle: 'MIT',
    });
    group.add(license);

    const reset = new Adw.ButtonRow({
        title: 'Reset to defaults',
    });
    reset.add_css_class('destructive-action');
    reset.connect('activated', () => {
        for (const key of settings.settings_schema.list_keys()) settings.reset(key);
        if (window !== undefined)
            window.add_toast(new Adw.Toast({ title: 'Settings reset to defaults' }));
    });
    group.add(reset);

    return { group, destroy() {} };
}
