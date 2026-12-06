/**
 * Value↔index mapping for Adw.ComboRow string pickers.
 *
 * `Adw.ComboRow` binds to a model index, not a string, so string settings need
 * an explicit map both ways. These helpers are pure and unit tested.
 */

/** Index of `value` in `values`, falling back to `fallback` (default 0). */
export function indexOfValue(values, value, fallback = 0) {
    const index = values.indexOf(value);
    return index === -1 ? fallback : index;
}

/** The value at `index`, falling back to `values[fallback]`. */
export function valueAtIndex(values, index, fallback = 0) {
    return values[index] ?? values[fallback] ?? values[0];
}

/** Build `{ labels, ids }` from records carrying `id` and a display label. */
export function options(records) {
    return {
        ids: records.map((record) => record.id),
        labels: records.map((record) => record.label),
    };
}
