/**
 * Places covered by Trends & Tips. Adding a market means adding an entry
 * here (and, for Fashion Standards, a profile in standards.js).
 *
 * `edition` is the Wikipedia language edition used as that market's
 * attention signal. It is a proxy, not a country measurement: see
 * EDITION_NOTES for what each one can and cannot tell us.
 */

export const LOCATIONS = [
  {
    slug: 'india', name: 'India', region: 'asia', lat: 20.6, lon: 78.9, edition: 'en', altEdition: 'hi',
    hemisphere: 'north',
    cities: [
      { slug: 'mumbai', name: 'Mumbai', lat: 19.076, lon: 72.8777 },
      { slug: 'delhi', name: 'Delhi', lat: 28.6139, lon: 77.209 },
      { slug: 'bengaluru', name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
      { slug: 'hyderabad', name: 'Hyderabad', lat: 17.385, lon: 78.4867 },
    ],
  },
  {
    slug: 'south-korea', name: 'South Korea', region: 'asia', lat: 36.5, lon: 127.9, edition: 'ko', hemisphere: 'north',
    cities: [{ slug: 'seoul', name: 'Seoul', lat: 37.5665, lon: 126.978 }],
  },
  {
    slug: 'japan', name: 'Japan', region: 'asia', lat: 36.2, lon: 138.25, edition: 'ja', hemisphere: 'north',
    cities: [
      { slug: 'tokyo', name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
      { slug: 'osaka', name: 'Osaka', lat: 34.6937, lon: 135.5023 },
    ],
  },
  {
    slug: 'china', name: 'China', region: 'asia', lat: 35.9, lon: 104.2, edition: 'zh', hemisphere: 'north',
    cities: [
      { slug: 'shanghai', name: 'Shanghai', lat: 31.2304, lon: 121.4737 },
      { slug: 'beijing', name: 'Beijing', lat: 39.9042, lon: 116.4074 },
    ],
  },
  {
    slug: 'united-states', name: 'United States', region: 'west', lat: 39.8, lon: -98.6, edition: 'en', hemisphere: 'north',
    cities: [
      { slug: 'new-york', name: 'New York', lat: 40.7128, lon: -74.006 },
      { slug: 'los-angeles', name: 'Los Angeles', lat: 34.0522, lon: -118.2437 },
      { slug: 'chicago', name: 'Chicago', lat: 41.8781, lon: -87.6298 },
    ],
  },
  {
    slug: 'united-kingdom', name: 'United Kingdom', region: 'west', lat: 54, lon: -2, edition: 'en', hemisphere: 'north',
    cities: [{ slug: 'london', name: 'London', lat: 51.5072, lon: -0.1276 }],
  },
  {
    slug: 'germany', name: 'Germany', region: 'west', lat: 51.2, lon: 10.45, edition: 'de', hemisphere: 'north',
    cities: [
      { slug: 'berlin', name: 'Berlin', lat: 52.52, lon: 13.405 },
      { slug: 'munich', name: 'Munich', lat: 48.1351, lon: 11.582 },
    ],
  },
  {
    slug: 'italy', name: 'Italy', region: 'west', lat: 42.8, lon: 12.5, edition: 'it', hemisphere: 'north',
    cities: [{ slug: 'milan', name: 'Milan', lat: 45.4642, lon: 9.19 }],
  },
  {
    slug: 'france', name: 'France', region: 'west', lat: 46.6, lon: 2.2, edition: 'fr', hemisphere: 'north',
    cities: [{ slug: 'paris', name: 'Paris', lat: 48.8566, lon: 2.3522 }],
  },
];

export const REGIONS = {
  asia: 'Asia',
  west: 'Western markets',
};

/** Every country and city as one flat list: { slug, name, country, lat, lon, ... }. */
export const PLACES = LOCATIONS.flatMap((country) => [
  { ...country, kind: 'country', country: country.slug, countryName: country.name },
  ...country.cities.map((city) => ({
    ...city, kind: 'city', country: country.slug, countryName: country.name, region: country.region,
    edition: country.edition, hemisphere: country.hemisphere,
  })),
]);

export const placeBySlug = (slug) => PLACES.find((p) => p.slug === slug) || null;

export const EDITIONS = {
  en: { label: 'English Wikipedia', market: 'English-language (global)' },
  ko: { label: 'Korean Wikipedia', market: 'South Korea' },
  ja: { label: 'Japanese Wikipedia', market: 'Japan' },
  zh: { label: 'Chinese Wikipedia', market: 'Chinese-language' },
  de: { label: 'German Wikipedia', market: 'Germany' },
  it: { label: 'Italian Wikipedia', market: 'Italy' },
  fr: { label: 'French Wikipedia', market: 'France' },
  hi: { label: 'Hindi Wikipedia', market: 'India (Hindi)' },
};

// What each edition can and cannot stand in for. Shown beside every
// country comparison so a language is never passed off as a country.
export const EDITION_NOTES = {
  en: 'English Wikipedia is read worldwide, so it cannot separate the United States, the United Kingdom or India. It shows global English-language attention.',
  ko: 'Korean Wikipedia readers are mostly in South Korea, though Namuwiki is more widely used there, so absolute numbers are small.',
  ja: 'Japanese Wikipedia readers are overwhelmingly in Japan.',
  zh: 'Wikipedia is blocked in mainland China, so Chinese Wikipedia mostly reflects Taiwan, Hong Kong, Singapore and the diaspora, not Shanghai or Beijing.',
  de: 'German Wikipedia also covers Austria and Switzerland.',
  it: 'Italian Wikipedia readers are mostly in Italy.',
  fr: 'French Wikipedia also covers Belgium, Switzerland, Canada and francophone Africa.',
  hi: 'Hindi Wikipedia has few fashion articles; most Indian readers use English Wikipedia.',
};
