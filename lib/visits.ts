import type { Place } from '../types';

// Every visit is its own entry. Entries with the same name are the same restaurant.
export interface Restaurant {
  key: string;
  visits: Place[]; // newest first
  latest: Place;
  rating: number; // average of rated visits, 0 if none
  isFavorite: boolean;
}

export const restaurantKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

export const newestFirst = (a: Place, b: Place) =>
  b.visitDate.localeCompare(a.visitDate) || b.createdAt - a.createdAt;

export function groupByRestaurant(visited: Place[]): Map<string, Restaurant> {
  const visitsByKey = new Map<string, Place[]>();
  for (const p of visited) {
    const key = restaurantKey(p.name);
    visitsByKey.set(key, [...(visitsByKey.get(key) ?? []), p]);
  }

  return new Map([...visitsByKey].map(([key, unsorted]) => {
    const visits = [...unsorted].sort(newestFirst);
    const rated = visits.filter((v) => v.rating > 0);
    return [key, {
      key,
      visits,
      latest: visits[0],
      rating: rated.length ? rated.reduce((sum, v) => sum + v.rating, 0) / rated.length : 0,
      isFavorite: visits.some((v) => v.isFavorite),
    }];
  }));
}

// Best average rating; ties go to the place visited more, then most recently
export function highestRated(restaurants: Restaurant[]): Restaurant | undefined {
  return restaurants
    .filter((r) => r.rating > 0)
    .sort((a, b) => b.rating - a.rating || b.visits.length - a.visits.length || newestFirst(a.latest, b.latest))[0];
}

// The same dish ordered again at the same restaurant counts once
export function dishesTried(restaurants: Restaurant[]): number {
  return restaurants.reduce((sum, r) => {
    const dishes = r.visits.flatMap((v) => (v.menuItems ?? []).map((m) => restaurantKey(m.name)));
    return sum + new Set(dishes).size;
  }, 0);
}

// Most weeks in a row (Monday to Sunday) with at least one visit
export function longestStreak(visited: Place[]): number {
  const weeks = [...new Set(visited.filter((p) => p.visitDate).map((p) => {
    const [y, m, d] = p.visitDate.slice(0, 10).split('-').map(Number);
    const day = Date.UTC(y, m - 1, d) / 86_400_000;
    return Math.floor((day + 3) / 7); // day 0 was a Thursday
  }))].sort((a, b) => a - b);

  let best = 0;
  let run = 0;
  weeks.forEach((week, i) => {
    run = i > 0 && week === weeks[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}
