/**
 * URL-keyed JSON cache with TTL, stale fallback, and atomic writes.
 *
 * One envelope per URL: `{ url, fetchedAt, body }`, named by the SHA-256 of the
 * URL. A write goes to a temp file then replaces the target, which is atomic on
 * one filesystem.
 */
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

Gio._promisify(Gio.File.prototype, 'load_contents_async', 'load_contents_finish');
Gio._promisify(Gio.File.prototype, 'replace_contents_async', 'replace_contents_finish');

export class FileCache {
    /**
     * @param {object} options
     * @param {string} options.directory
     * @param {() => Date} options.now
     * @param {boolean} [options.disabled]
     */
    constructor({ directory, now, disabled = false }) {
        this._directory = directory;
        this._now = now;
        this._disabled = disabled;
    }

    /** A cache entry younger than `ttlMs`, or undefined. */
    async getFresh(url, ttlMs) {
        const entry = await this._read(url);
        if (entry === undefined) return undefined;
        const age = this._now().getTime() - new Date(entry.fetchedAt).getTime();
        if (Number.isNaN(age) || age < 0 || age > ttlMs) return undefined;
        return entry;
    }

    /** A cache entry of any age, or undefined. */
    async getStale(url) {
        return this._read(url);
    }

    /** Store a body, stamped with the current instant. */
    async set(url, body) {
        if (this._disabled) return;
        const path = this._pathFor(url);
        const envelope = {
            url,
            fetchedAt: this._now().toISOString(),
            body,
        };
        try {
            GLib.mkdir_with_parents(this._directory, 0o700);
            const file = Gio.File.new_for_path(path);
            const bytes = new TextEncoder().encode(`${JSON.stringify(envelope)}\n`);
            await file.replace_contents_async(
                bytes,
                null,
                false,
                Gio.FileCreateFlags.REPLACE_DESTINATION,
                null,
            );
        } catch (error) {
            console.warn(`[hijri] cache write failed for ${url}:`, error);
        }
    }

    async _read(url) {
        if (this._disabled) return undefined;
        try {
            const file = Gio.File.new_for_path(this._pathFor(url));
            const [, contents] = await file.load_contents_async(null);
            const parsed = JSON.parse(new TextDecoder().decode(contents));
            if (parsed === null || typeof parsed !== 'object' || parsed.url !== url)
                return undefined;
            return { body: parsed.body, fetchedAt: parsed.fetchedAt };
        } catch {
            return undefined;
        }
    }

    _pathFor(url) {
        const digest = GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, url, -1);
        return GLib.build_filenamev([this._directory, `${digest}.json`]);
    }
}
