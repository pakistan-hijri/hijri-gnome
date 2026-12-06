/**
 * Prayer profile identifiers and labels from the published hijri-api contract.
 */
export const PROFILE_IDS = ['sunni_hanafi', 'sunni_asr1', 'shia_jafari'];

export const PROFILE_LABELS = {
    sunni_hanafi: 'Sunni (Hanafi)',
    sunni_asr1: 'Sunni (earlier Asr)',
    shia_jafari: 'Shia (Jafari)',
};

export function isProfileId(value) {
    return PROFILE_IDS.includes(value);
}
