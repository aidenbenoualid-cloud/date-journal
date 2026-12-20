'use client';
import { useState } from 'react';
import { BookOpen, ChevronDown, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import PlaceCard from '../../../components/PlaceCard';
import { Chip, CategoryChip, ChipRow, EmptyState, Loading } from '../../../components/ui';
import { categoryOf } from '../../../lib/categories';
import { fmtDate } from '../../../lib/dates';
import { groupByRestaurant, restaurantKey } from '../../../lib/visits';
import { Place } from '../../../types';

function groupByMonth(places: Place[]) {
  const out: Record<string, Place[]> = {};
  places.forEach((p) => {
    const key = fmtDate(p.visitDate, { month: 'long', year: 'numeric' });
    out[key] = [...(out[key] ?? []), p];
  });
  return out;
}

export default function JournalPage() {
  const { coupleCode } = useCoupleCode();
  const { visited, loading } = usePlaces(coupleCode);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState(0);

  const [filtersOpen, setFiltersOpen] = useState(false);

  const restaurants = groupByRestaurant(visited);
  const activeFilters = [
    catFilter !== 'all' && categoryOf(catFilter).label,
    ratingFilter !== 0 && `${ratingFilter} star${ratingFilter > 1 ? 's' : ''}`,
  ].filter(Boolean).join(', ');

  const usedCats = Array.from(new Set(visited.map((p) => p.category)));

  const filtered = visited.filter((p) => {
    const matchesCat = catFilter === 'all' || p.category === catFilter;
    const matchesRating = ratingFilter === 0 || p.rating === ratingFilter;
    const matchesSearch = !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.address.toLowerCase().includes(search.toLowerCase()) ||
      p.category.includes(search.toLowerCase()) ||
      p.occasion?.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesRating && matchesSearch;
  });

  const groups = groupByMonth(filtered);

  return (
    <div className="page">
      <div className="flex items-baseline justify-between">
        <h1 className="page-title">Our Journal</h1>
        <span className="text-sm font-medium text-brown-mid">{visited.length} {visited.length === 1 ? 'visit' : 'visits'}</span>
      </div>

      <div className="relative mt-6">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brown-light" aria-hidden />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          aria-label="Search your journal"
          className="field !px-11"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            aria-label="Clear search"
            className="absolute right-1 top-1/2 -translate-y-1/2 p-3 text-brown-light hover:text-primary"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-controls="journal-filters"
          className="-ml-1 flex min-w-0 items-center gap-2 px-1 py-2.5 text-[15px] font-semibold text-brown-dark"
        >
          <SlidersHorizontal size={17} className="flex-shrink-0 text-primary" aria-hidden />
          Filters
          {activeFilters && <span className="truncate font-medium text-primary">{activeFilters}</span>}
          <ChevronDown size={18} className={`flex-shrink-0 text-brown-light transition-transform ${filtersOpen ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        {activeFilters && (
          <button
            type="button"
            onClick={() => { setCatFilter('all'); setRatingFilter(0); }}
            className="px-1 py-2.5 text-sm font-semibold text-brown-mid hover:text-primary"
          >
            Clear
          </button>
        )}
      </div>

      <div id="journal-filters" hidden={!filtersOpen} className="space-y-1">
        {usedCats.length > 1 && (
          <ChipRow>
            <Chip active={catFilter === 'all'} onClick={() => setCatFilter('all')}>All</Chip>
            {usedCats.map((cat) => (
              <CategoryChip key={cat} category={cat} active={catFilter === cat} onClick={() => setCatFilter(cat)} />
            ))}
          </ChipRow>
        )}
        <div className="grid grid-cols-6 gap-1.5 py-1 md:flex md:gap-2">
          {[0, 5, 4, 3, 2, 1].map((r) => (
            <Chip key={r} active={ratingFilter === r} onClick={() => setRatingFilter(r)} className="justify-center !px-0 md:!px-4">
              {r === 0 ? 'Any' : (
                <>
                  {r}
                  <Star size={14} className={ratingFilter === r ? 'fill-white text-white' : 'fill-amber-400 text-amber-400'} aria-label="stars" />
                </>
              )}
            </Chip>
          ))}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        visited.length === 0
          ? <EmptyState icon={BookOpen} title="Your journal is empty" hint="Tap + to add your first place." />
          : <EmptyState icon={Search} title="No matches" hint="Try a different search or filter." />
      ) : (
        <div className="mt-5 space-y-8">
          {Object.entries(groups).map(([month, places]) => (
            <section key={month}>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="section-title">{month}</h2>
                <span className="text-sm text-brown-light">{places.length}</span>
              </div>
              <div className="panel divide-y divide-line overflow-hidden">
                {places.map((p) => <PlaceCard key={p.id} place={p} restaurant={restaurants.get(restaurantKey(p.name))} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
