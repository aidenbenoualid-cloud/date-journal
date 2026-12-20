import type { Category } from '../types';

const GEOAPIFY = 'https://api.geoapify.com/v1/geocode';
const GEOAPIFY_KEY = '1a55e66d967e4215a1fe6e70b9ab046b';
const NEARBY_METERS = 50_000;

export interface LatLon { lat: number; lon: number }

export interface SearchResult extends LatLon {
  name: string; // empty for plain addresses
  address: string;
  category?: Category;
  isFood: boolean;
}

const STATES: Record<string, string> = Object.fromEntries(
  ('Alabama:AL,Alaska:AK,Arizona:AZ,Arkansas:AR,California:CA,Colorado:CO,Connecticut:CT,Delaware:DE,District of Columbia:DC,'
  + 'Florida:FL,Georgia:GA,Hawaii:HI,Idaho:ID,Illinois:IL,Indiana:IN,Iowa:IA,Kansas:KS,Kentucky:KY,Louisiana:LA,Maine:ME,'
  + 'Maryland:MD,Massachusetts:MA,Michigan:MI,Minnesota:MN,Mississippi:MS,Missouri:MO,Montana:MT,Nebraska:NE,Nevada:NV,'
  + 'New Hampshire:NH,New Jersey:NJ,New Mexico:NM,New York:NY,North Carolina:NC,North Dakota:ND,Ohio:OH,Oklahoma:OK,Oregon:OR,'
  + 'Pennsylvania:PA,Rhode Island:RI,South Carolina:SC,South Dakota:SD,Tennessee:TN,Texas:TX,Utah:UT,Vermont:VT,Virginia:VA,'
  + 'Washington:WA,West Virginia:WV,Wisconsin:WI,Wyoming:WY').split(',').map((s) => s.split(':')),
);

function formatAddress(p: any): string {
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const state = p.state_code ?? STATES[p.state] ?? p.state;
  const isUS = (p.country_code ?? p.countrycode ?? '').toLowerCase() === 'us';
  return [
    street,
    p.city ?? p.town ?? p.village ?? p.county,
    [state, p.postcode].filter(Boolean).join(' '),
    !isUS && p.country,
  ].filter(Boolean).join(', ');
}

// `kind` is e.g. "catering.cafe.coffee_shop" (Geoapify) or "amenity.cafe" (Photon)
function toCategory(kind: string): Category | undefined {
  if (/bakery|pastry/.test(kind)) return 'bakery';
  if (/ice_cream|dessert|confectionery|chocolate/.test(kind)) return 'dessert';
  if (/cafe|coffee/.test(kind)) return 'coffee';
  if (/\b(bar|pub|biergarten|nightclub)\b/.test(kind)) return 'bar';
  if (/restaurant|fast_food|food_court/.test(kind)) return 'restaurant';
  return undefined;
}

async function getFeatures(url: string, signal: AbortSignal): Promise<any[]> {
  const res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]) });
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  return (await res.json()).features ?? [];
}

async function geoapify(query: string, near: LatLon | null, nearbyOnly: boolean, signal: AbortSignal): Promise<SearchResult[]> {
  const params = new URLSearchParams({ text: query, limit: '10', apiKey: GEOAPIFY_KEY });
  if (near) params.set('bias', `proximity:${near.lon},${near.lat}`);
  if (near && nearbyOnly) params.set('filter', `circle:${near.lon},${near.lat},${NEARBY_METERS}`);
  return (await getFeatures(`${GEOAPIFY}/autocomplete?${params}`, signal)).map(({ properties: p }) => {
    const category = toCategory(p.category ?? '');
    return {
      name: p.result_type === 'amenity' ? p.name ?? '' : '',
      address: formatAddress(p) || p.formatted,
      lat: p.lat,
      lon: p.lon,
      category,
      isFood: !!category,
    };
  });
}

async function photon(query: string, near: LatLon | null, signal: AbortSignal): Promise<SearchResult[]> {
  const params = new URLSearchParams({ q: query, limit: '10', lang: 'en' });
  if (near) { params.set('lat', String(near.lat)); params.set('lon', String(near.lon)); }
  return (await getFeatures(`https://photon.komoot.io/api/?${params}`, signal)).map(({ properties: p, geometry }) => {
    const category = toCategory(`${p.osm_key}.${p.osm_value}`);
    const isVenue = ['amenity', 'shop', 'tourism', 'leisure', 'craft'].includes(p.osm_key);
    return {
      name: isVenue ? p.name ?? '' : '',
      address: formatAddress(p.osm_key === 'highway' ? { ...p, street: p.name } : p),
      lat: geometry.coordinates[1],
      lon: geometry.coordinates[0],
      category,
      isFood: !!category,
    };
  });
}

export function milesBetween(a: LatLon, b: LatLon): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

export function formatMiles(miles: number): string {
  if (miles < 0.1) return '<0.1 mi';
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles).toLocaleString('en-US')} mi`;
}

const simplify = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Best text match first, then food before other venues, then nearest
export function rankResults(results: SearchResult[], query: string, near: LatLon | null, venuesOnly: boolean): SearchResult[] {
  const words = simplify(query).split(' ');
  const score = (r: SearchResult) => {
    // Every typed word has to start a word, so "20" doesn't match "120"
    const matches = (text: string) => {
      const parts = simplify(text).split(' ');
      return words.every((w) => parts.some((part) => part.startsWith(w)));
    };
    const match = matches(r.name) ? 0 : matches(`${r.name} ${r.address}`) ? 2 : 4;
    return match + (r.isFood || !venuesOnly ? 0 : 1);
  };

  const unique: SearchResult[] = [];
  for (const r of results) {
    if (!r.address || (venuesOnly && !r.name)) continue;
    const isRepeat = unique.some((u) =>
      simplify(u.name) === simplify(r.name) && (u.address === r.address || milesBetween(u, r) < 0.05));
    if (!isRepeat) unique.push(r);
  }

  return unique
    .map((r, i) => ({ r, i, score: score(r), miles: near ? milesBetween(near, r) : 0 }))
    .sort((a, b) => a.score - b.score || a.miles - b.miles || a.i - b.i)
    .slice(0, 6)
    .map(({ r }) => r);
}

export async function searchPlaces(
  query: string, location: LatLon | null, venuesOnly: boolean, signal: AbortSignal,
): Promise<SearchResult[]> {
  // About 100 yards of precision is plenty for finding nearby results
  const near = location && { lat: Number(location.lat.toFixed(3)), lon: Number(location.lon.toFixed(3)) };
  const settled = await Promise.allSettled([geoapify(query, near, true, signal), photon(query, near, signal)]);
  const found = settled.flatMap((s) => (s.status === 'fulfilled' ? s.value : []));
  let ranked = rankResults(found, query, location, venuesOnly);

  if (near && ranked.length === 0) {
    const anywhere = await geoapify(query, near, false, signal).catch(() => []);
    ranked = rankResults(anywhere, query, location, venuesOnly);
  }
  return ranked;
}

export function getLocation(options?: PositionOptions): Promise<LatLon> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Location is not available')); return; }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude }),
      reject,
      options,
    );
  });
}

export async function addressAt({ lat, lon }: LatLon): Promise<string> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon), limit: '1', apiKey: GEOAPIFY_KEY });
  const [feature] = await getFeatures(`${GEOAPIFY}/reverse?${params}`, new AbortController().signal);
  const address = feature && (formatAddress(feature.properties) || feature.properties.formatted);
  if (!address) throw new Error('No address found');
  return address;
}
