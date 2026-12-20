import type { Place } from '../types';
import { CATEGORIES } from './categories';
import { LatLon, milesBetween } from './search';

export type WishlistSort = 'newest' | 'nearest' | 'priceLow' | 'priceHigh' | 'type';

// undefined when we don't know where you are, or where the place is
export function milesTo(place: Place, from: LatLon | null): number | undefined {
  if (!from || (place.latitude === 0 && place.longitude === 0)) return undefined;
  return milesBetween(from, { lat: place.latitude, lon: place.longitude });
}

// Ties keep newest first
export function sortWishlist(places: Place[], sort: WishlistSort, from: LatLon | null): Place[] {
  const typeOrder = (p: Place) => {
    const i = CATEGORIES.indexOf(p.category);
    return i === -1 ? CATEGORIES.length : i;
  };
  return [...places].sort((a, b) => {
    let order = 0;
    if (sort === 'nearest') {
      const [x, y] = [milesTo(a, from) ?? Number.MAX_VALUE, milesTo(b, from) ?? Number.MAX_VALUE];
      order = x - y;
    }
    if (sort === 'priceLow') order = a.priceRange - b.priceRange;
    if (sort === 'priceHigh') order = b.priceRange - a.priceRange;
    if (sort === 'type') order = typeOrder(a) - typeOrder(b);
    return order || b.createdAt - a.createdAt;
  });
}
