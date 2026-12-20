'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import { Category } from '../../../types';
import { groupByRestaurant } from '../../../lib/visits';
import { CATEGORIES, categoryOf } from '../../../lib/categories';
import { CategoryChip, Chip, ChipRow } from '../../../components/ui';

const PlacesMap = dynamic(() => import('../../../components/PlacesMap'), { ssr: false });

export default function MapPage() {
  const { coupleCode } = useCoupleCode();
  const { visited, loading } = usePlaces(coupleCode);
  const [filter, setFilter] = useState<Category | 'all'>('all');

  const [filtersOpen, setFiltersOpen] = useState(false);

  function choose(next: Category | 'all') {
    setFilter(next);
    setFiltersOpen(false);
  }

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
        <button
          type="button"
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-controls="map-filters"
          className="pointer-events-auto ml-5 mt-3 flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-brown-dark shadow-card md:hidden"
        >
          <SlidersHorizontal size={16} className="text-primary" aria-hidden />
          Filters
          {filter !== 'all' && <span className="font-medium text-primary">{categoryOf(filter).label}</span>}
          <ChevronDown size={17} className={`text-brown-light transition-transform ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        <div id="map-filters" className={`pointer-events-auto mt-2 px-5 md:mt-4 md:block ${filtersOpen ? '' : 'hidden'}`}>
          <ChipRow>
          <Chip active={filter === 'all'} onClick={() => choose('all')}>All</Chip>
          {CATEGORIES.map((c) => (
            <CategoryChip key={c} category={c} active={filter === c} onClick={() => choose(c)} />
          ))}
          </ChipRow>
        </div>
      </div>

      <PlacesMap restaurants={filtered} />

      {!loading && visited.length === 0 && (
        <div className="panel absolute inset-x-5 bottom-32 z-10 p-5 text-center font-medium text-brown-dark md:bottom-8">
          No places yet. Tap + to add your first.
        </div>
      )}
    </div>
  );
}
