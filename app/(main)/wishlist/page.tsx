'use client';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Bookmark } from 'lucide-react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import PlaceCard from '../../../components/PlaceCard';
import { Chip, EmptyState, Loading } from '../../../components/ui';
import { categoryOf } from '../../../lib/categories';
import { LatLon, getLocation } from '../../../lib/search';
import { WishlistSort, milesTo, sortWishlist } from '../../../lib/wishlist';
import { Place } from '../../../types';

const STORAGE_KEY = 'wishlist_sort';
const SORTS: WishlistSort[] = ['newest', 'nearest', 'priceLow', 'priceHigh', 'type'];

export default function WishlistPage() {
  const { coupleCode } = useCoupleCode();
  const { wishlist, loading } = usePlaces(coupleCode);
  const [sort, setSort] = useState<WishlistSort>('newest');
  const [location, setLocation] = useState<LatLon | null>(null);
  const [locationStatus, setLocationStatus] = useState('');

  // Keep the chosen order after opening a place and coming back
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as WishlistSort;
    if (SORTS.includes(saved)) choose(saved);
  }, []);

  function choose(next: WishlistSort) {
    setSort(next);
    localStorage.setItem(STORAGE_KEY, next);
    setLocationStatus('');
    if (next !== 'nearest') return;
    if (!location) setLocationStatus('Finding you…');
    getLocation({ timeout: 10_000, maximumAge: 60_000 }).then(
      (here) => { setLocation(here); setLocationStatus(''); },
      (err) => setLocationStatus(err?.code === 1 ? 'Location access is off for this site.' : 'Couldn’t find your location. Try again.'),
    );
  }

  const byPrice = sort === 'priceLow' || sort === 'priceHigh';
  const PriceArrow = sort === 'priceHigh' ? ArrowDown : ArrowUp;
  const chipClass = 'justify-center !px-0';
  const sorted = sortWishlist(wishlist, sort, location);

  const groups = new Map<string, Place[]>();
  for (const p of sorted) {
    const key = sort === 'type' ? categoryOf(p.category).label : '';
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }

  return (
    <div className="page">
      <div className="flex items-baseline justify-between">
        <h1 className="page-title">Wishlist</h1>
        <span className="text-sm font-medium text-brown-mid">{wishlist.length} {wishlist.length === 1 ? 'place' : 'places'}</span>
      </div>

      {loading ? (
        <Loading />
      ) : wishlist.length === 0 ? (
        <EmptyState icon={Bookmark} title="Nothing here yet" hint="Turn on “Add to wishlist” when you add a place." />
      ) : (
        <>
          <div role="group" aria-label="Sort by" className="mt-6 grid grid-cols-4 gap-1.5">
            <Chip active={sort === 'newest'} onClick={() => choose('newest')} className={chipClass}>Newest</Chip>
            <Chip active={sort === 'nearest'} onClick={() => choose('nearest')} className={chipClass}>Nearest</Chip>
            <Chip active={byPrice} onClick={() => choose(sort === 'priceLow' ? 'priceHigh' : 'priceLow')} className={chipClass}>
              Price
              {byPrice && <PriceArrow size={15} aria-label={sort === 'priceLow' ? 'low to high' : 'high to low'} />}
            </Chip>
            <Chip active={sort === 'type'} onClick={() => choose('type')} className={chipClass}>Type</Chip>
          </div>
          {locationStatus && <p role="status" className="mt-3 text-sm text-brown-mid">{locationStatus}</p>}

          <div className="mt-5 space-y-7">
            {[...groups].map(([label, places]) => (
              <section key={label}>
                {label && (
                  <div className="mb-3 flex items-baseline justify-between">
                    <h2 className="section-title">{label}</h2>
                    <span className="text-sm text-brown-light">{places.length}</span>
                  </div>
                )}
                <div className="panel divide-y divide-line overflow-hidden">
                  {places.map((p) => <PlaceCard key={p.id} place={p} miles={milesTo(p, location)} />)}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
