'use client';
import { useState } from 'react';
import { BookOpen, Search, Star, X } from 'lucide-react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import PlaceCard from '../../../components/PlaceCard';
import { Chip, CategoryChip, ChipRow, EmptyState, Loading } from '../../../components/ui';
import { fmtDate } from '../../../lib/dates';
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
        <span className="text-sm font-medium text-brown-mid">{visited.length} {visited.length === 1 ? 'place' : 'places'}</span>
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

      <div className="mt-3 space-y-1">
        {usedCats.length > 1 && (
          <ChipRow>
            <Chip active={catFilter === 'all'} onClick={() => setCatFilter('all')}>All</Chip>
            {usedCats.map((cat) => (
              <CategoryChip key={cat} category={cat} active={catFilter === cat} onClick={() => setCatFilter(cat)} />
            ))}
          </ChipRow>
        )}
        <ChipRow>
          {[0, 5, 4, 3, 2, 1].map((r) => (
            <Chip key={r} active={ratingFilter === r} onClick={() => setRatingFilter(r)}>
              {r === 0 ? 'Any rating' : (
                <>
                  {r}
                  <Star size={14} className={ratingFilter === r ? 'fill-white text-white' : 'fill-amber-400 text-amber-400'} aria-label="stars" />
                </>
              )}
            </Chip>
          ))}
        </ChipRow>
      </div>

      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        visited.length === 0
          ? <EmptyState icon={BookOpen} title="Your journal is empty" hint="Tap + to add your first place." />
          : <EmptyState icon={Search} title="No matches" hint="Try a different search or filter." />
      ) : (
        <div className="mt-8 space-y-8">
          {Object.entries(groups).map(([month, places]) => (
            <section key={month}>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="section-title">{month}</h2>
                <span className="text-sm text-brown-light">{places.length}</span>
              </div>
              <div className="panel divide-y divide-line overflow-hidden">
                {places.map((p) => <PlaceCard key={p.id} place={p} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
