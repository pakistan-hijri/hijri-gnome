/**
 * A Hijri details row in the clock menu's displays column: today's Hijri date,
 * the Urdu month name, confidence, and the Ramadan Sehri/Iftar line.
 *
 * Styled like the shell's events and world-clocks sections so it reads as a
 * native part of the date menu.
 */
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';

import { formatTime } from '../render/time.js';
import { confidenceLabel, isApproximate } from '../render/text.js';

export class HijriSection {
    /**
     * @param {object} options
     * @param {St.Widget} options.host - the displays box to insert into
     * @param {Function} options.getView - returns the current today view
     * @param {Function} options.getFormat - returns '12h'|'24h'
     * @param {() => Date} [options.now]
     */
    constructor({ host, getView, getFormat, now = () => new Date() }) {
        this._host = host;
        this._getView = getView;
        this._getFormat = getFormat;
        this._now = now;

        this._root = new St.BoxLayout({
            style_class: 'hijri-details-button events-button',
            orientation: Clutter.Orientation.VERTICAL,
            x_expand: true,
        });

        const header = new St.BoxLayout({
            style_class: 'hijri-details-header',
            x_expand: true,
        });
        this._title = new St.Label({
            style_class: 'hijri-details-title',
            text: 'Hijri',
            x_expand: true,
            x_align: Clutter.ActorAlign.START,
        });
        this._urdu = new St.Label({
            style_class: 'hijri-details-urdu',
            x_align: Clutter.ActorAlign.END,
        });
        this._urdu.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
        this._urdu.set_text_direction(Clutter.TextDirection.RTL);
        header.add_child(this._title);
        header.add_child(this._urdu);
        this._root.add_child(header);

        this._date = new St.Label({
            style_class: 'hijri-details-date',
            x_align: Clutter.ActorAlign.START,
        });
        this._root.add_child(this._date);

        this._meta = new St.Label({
            style_class: 'hijri-details-meta',
            x_align: Clutter.ActorAlign.START,
        });
        this._root.add_child(this._meta);

        this._notice = new St.Label({
            style_class: 'hijri-details-notice',
            x_align: Clutter.ActorAlign.START,
        });
        this._root.add_child(this._notice);

        host.insert_child_at_index(this._root, 0);
        this.render();
    }

    /** Repaint from the current resolved view. */
    render() {
        const view = this._getView();
        const format = this._getFormat();

        if (view === null) {
            this._urdu.text = '';
            this._date.text = 'Hijri date unavailable';
            this._meta.text = '';
            this._notice.visible = false;
            return;
        }

        const { hijri } = view;
        this._urdu.text = hijri.monthName.ur;
        this._date.text = `${hijri.day} ${hijri.monthName.en} ${hijri.year} AH`;

        const context = `${view.city} · ${confidenceLabel(hijri.confidence)}`;
        this._meta.text = context;

        const lines = [];
        if (view.ramadan && view.sehriIftar !== null) {
            lines.push(
                `Sehri ends ${formatTime(view.sehriIftar.sehriEnds, format)} · ` +
                    `Iftar ${formatTime(view.sehriIftar.iftar, format)}`,
            );
        }
        if (isApproximate(hijri.confidence)) lines.push('Only confirmed dates are official.');

        this._notice.text = lines.join('\n');
        this._notice.visible = lines.length > 0;

        if (view.ramadan) this._root.add_style_class_name('hijri-details-ramadan');
        else this._root.remove_style_class_name('hijri-details-ramadan');
    }

    get actor() {
        return this._root;
    }

    destroy() {
        this._root?.destroy();
        this._root = null;
    }
}
