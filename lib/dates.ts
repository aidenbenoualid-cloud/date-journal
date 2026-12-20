import type { Place } from '../types';

// Visit dates are plain YYYY-MM-DD days in the user's own time zone.
const pad = (n: number) => String(n).padStart(2, '0');

const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = () => localDay(new Date());

export function fmtDate(day: string, options: Intl.DateTimeFormatOptions) {
  const [y, m, d] = day.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', options);
}

// Before this fix, the form defaulted to the UTC day, so places added in the
// evening were saved as the next day. Those are shown on the day they were added.
const FIXED_AT = Date.UTC(2026, 11, 21, 12);

export function correctVisitDate(place: Place): Place {
  if (place.visitDateChecked || !place.visitDate || !place.createdAt || place.createdAt >= FIXED_AT) return place;
  const created = new Date(place.createdAt);
  const addedOn = localDay(created);
  const savedWithUtcDay = place.visitDate === created.toISOString().slice(0, 10) && place.visitDate > addedOn;
  return savedWithUtcDay ? { ...place, visitDate: addedOn } : place;
}
