/**
 * Small text helpers for confidence and Ramadan presentation.
 */
export const CONFIDENCE_LABELS = {
    confirmed: 'Confirmed',
    estimated: 'Estimated',
    predicted: 'Predicted',
    unconfirmed: 'Unconfirmed',
    mixed: 'Mixed',
};

/** Human label for a confidence value, including the `mixed` summary. */
export function confidenceLabel(confidence) {
    return CONFIDENCE_LABELS[confidence] ?? 'Unknown';
}

/** True when any day is not officially confirmed. */
export function isApproximate(confidence) {
    return confidence !== 'confirmed';
}

/** The short notice shown when dates are not official. */
export const APPROXIMATE_NOTICE = 'Only confirmed dates are official.';

/** A Ramadan summary line for the details row. */
export const RAMADAN_NOTE = 'Sehri ends at Fajr; Iftar at Maghrib.';
