'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import { Category } from '../../../types';
import { groupByRestaurant } from '../../../lib/visits';
import { CATEGORIES } from '../../../lib/categories';
import { CategoryChip, Chip } from '../../../components/ui';

const LeafletMap = dynamic(() => import('../../../components/LeafletMap'), { ssr: false });

export default function MapPage() {
  const { coupleCode } = useCoupleCode();
  const { visited, loading } = usePlaces(coupleCode);
  const [filter, setFilter] = useState<Category | 'all'>('all');

  const restaurants = [...groupByRestaurant(visited).values()];
  const filtered = filter === 'all' ? restaurants : restaurants.filter((r) => r.latest.category === filter);

  return (
    <div className="relative -mb-28 h-dvh w-full md:mb-0">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-cream via-cream/80 to-transparent pb-10"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1.5rem)' }}
      >
        <div className="flex items-baseline justify-between px-5">
          <h1 className="page-title">Our Map</h1>
          <span className="text-sm font-medium text-brown-mid">{filtered.length} {filtered.length === 1 ? 'place' : 'places'}</span>
        </div>
        <div className="no-scrollbar pointer-events-auto mt-4 flex gap-2 overflow-x-auto px-5 py-1">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>All</Chip>
          {CATEGORIES.map((c) => (
            <CategoryChip key={c} category={c} active={filter === c} onClick={() => setFilter(c)} />
          ))}
        </div>
      </div>

      <LeafletMap restaurants={filtered} />

      {!loading && visited.length === 0 && (
        <div className="panel absolute inset-x-5 bottom-32 z-10 p-5 text-center font-medium text-brown-dark md:bottom-8">
          No places yet. Tap + to add your first.
        </div>
      )}
    </div>
  );
}
