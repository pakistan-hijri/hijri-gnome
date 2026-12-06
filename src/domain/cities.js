/**
 * Faithful copies of the published cities so the extension works before the
 * first successful fetch, and offline.
 */
export const KNOWN_CITIES = [
    { id: 'karachi', name: 'Karachi', province: 'Sindh' },
    { id: 'lahore', name: 'Lahore', province: 'Punjab' },
    { id: 'peshawar', name: 'Peshawar', province: 'Khyber Pakhtunkhwa' },
    { id: 'quetta', name: 'Quetta', province: 'Balochistan' },
];

export function isCityId(value) {
    return KNOWN_CITIES.some((city) => city.id === value);
}

export function cityLabel(city) {
    return `${city.name} — ${city.province}`;
}
