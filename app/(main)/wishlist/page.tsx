'use client';
import { Bookmark } from 'lucide-react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import PlaceCard from '../../../components/PlaceCard';
import { EmptyState, Loading } from '../../../components/ui';

export default function WishlistPage() {
  const { coupleCode } = useCoupleCode();
  const { wishlist, loading } = usePlaces(coupleCode);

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
        <div className="panel mt-6 divide-y divide-line overflow-hidden">
          {wishlist.map((p) => <PlaceCard key={p.id} place={p} />)}
        </div>
      )}
    </div>
  );
}
