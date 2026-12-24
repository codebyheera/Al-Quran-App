/**
 * lib/worldPlaces.js: city search outside Pakistan (Open-Meteo geocoding, free,
 * no key, data from GeoNames). Towns in Pakistan come from data/pakistanPlaces.js,
 * where every location has been checked.
 */

const NAMES = { Mecca: 'Makkah', Medina: 'Madinah' }; // in Saudi Arabia
const cache = new Map();

export async function searchWorld(query, signal) {
  const q = query.trim().toLowerCase();
  if (cache.has(q)) return cache.get(q);
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?count=20&language=en&name=${encodeURIComponent(q)}`,
    { signal },
  );
  if (!res.ok) throw new Error(`geocoding ${res.status}`);
  const places = ((await res.json()).results || [])
    .filter((r) => r.country_code !== 'PK' && r.feature_code?.startsWith('PPL') && r.population >= 1000)
    .slice(0, 8)
    .map((r) => ({
      name: (r.country_code === 'SA' && NAMES[r.name]) || r.name,
      region: [r.admin1 !== r.name && r.admin1, r.country].filter(Boolean).join(', '),
      lat: r.latitude,
      lng: r.longitude,
      country: r.country_code,
    }));
  cache.set(q, places);
  return places;
}
