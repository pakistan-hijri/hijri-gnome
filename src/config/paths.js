/**
 * Cache directory resolution, XDG-first, matching the sibling tools.
 */
import GLib from 'gi://GLib';

export function cacheDirectory() {
    const cacheHome = GLib.get_user_cache_dir();
    return GLib.build_filenamev([cacheHome, 'hijri-gnome']);
}
