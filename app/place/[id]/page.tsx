'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Plus, Star } from 'lucide-react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import { deletePlace, setFavorite } from '../../../lib/places';
import { PRICE, categoryOf } from '../../../lib/categories';
import { fmtDate } from '../../../lib/dates';
import { groupByRestaurant, restaurantKey } from '../../../lib/visits';
import { IconButton, Loading } from '../../../components/ui';
import Visit from '../../../components/Visit';
import VisitEditor from '../../../components/VisitEditor';
import { Place } from '../../../types';

export default function PlaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { coupleCode } = useCoupleCode();
  const { places, visited } = usePlaces(coupleCode);
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);

  const place = places.find((p) => p.id === id);
  const restaurant = place && !place.isWishlist
    ? groupByRestaurant(visited).get(restaurantKey(place.name))
    : undefined;
  const visits = restaurant?.visits ?? (place ? [place] : []);
  const openedOlderVisit = visits.findIndex((v) => v.id === id) > 0;

  // Opening an older visit from the journal jumps straight to it
  useEffect(() => {
    if (openedOlderVisit) document.getElementById(`visit-${id}`)?.scrollIntoView();
  }, [openedOlderVisit, id]);

  if (!place || !coupleCode) return <Loading full />;

  const info = restaurant?.latest ?? place;
  const { label, color, icon: CategoryIcon } = categoryOf(info.category);
  const editing = visits.find((v) => v.id === editingId);
  const isFavorite = visits.some((v) => v.isFavorite);

  if (editing) {
    return (
      <VisitEditor
        place={editing}
        coupleCode={coupleCode}
        onClose={() => { setEditingId(null); window.scrollTo(0, 0); }}
      />
    );
  }

  async function confirmDelete(visit: Place) {
    const others = visits.filter((v) => v.id !== visit.id);
    const what = others.length > 0
      ? `your ${fmtDate(visit.visitDate, { month: 'long', day: 'numeric' })} visit to ${visit.name}`
      : `“${visit.name}”`;
    if (!confirm(`Delete ${what}?`)) return;
    if (visit.id === id && others.length > 0) router.replace(`/place/${others[0].id}`);
    await deletePlace(coupleCode!, visit.id);
    if (others.length === 0) window.location.replace(visit.isWishlist ? '/wishlist' : '/journal');
  }

  return (
    <div className="min-h-dvh bg-cream">
      <div className="sticky top-0 z-20 bg-cream/90 backdrop-blur-lg" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5">
          <Link
            href={place.isWishlist ? '/wishlist' : '/journal'}
            aria-label="Back"
            className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full text-brown-dark hover:bg-rose-100"
          >
            <ArrowLeft size={22} />
          </Link>
          <IconButton
            label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            onClick={() => setFavorite(coupleCode, visits, !isFavorite)}
            className="-mr-3 text-brown-dark hover:bg-rose-100"
          >
            <Star size={21} className={isFavorite ? 'fill-primary text-primary' : ''} />
          </IconButton>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-5 pb-16 pt-4">
        <header>
          <div className="flex items-center gap-3 text-sm font-medium text-brown-mid">
            <span className="inline-flex items-center gap-1.5">
              <CategoryIcon size={17} color={color} aria-hidden /> {label}
            </span>
            <span>{PRICE[info.priceRange]}</span>
            {place.isWishlist && <span className="rounded-full bg-rose-100 px-3 py-1 text-primary-dark">Wishlist</span>}
          </div>
          <h1 className="mt-2 break-words font-display text-[2.75rem] font-bold leading-none tracking-tight text-brown-dark">{info.name}</h1>
          <p className="mt-4 flex gap-2.5 text-[15px] text-brown-mid">
            <MapPin size={18} strokeWidth={1.75} className="mt-0.5 flex-shrink-0 text-primary" aria-hidden />
            <span className="min-w-0">{info.address}</span>
          </p>
          {restaurant && visits.length > 1 && (
            <dl className="mt-6 flex gap-10">
              <div className="flex flex-col-reverse">
                <dt className="text-sm text-brown-mid">Visits</dt>
                <dd className="font-display text-3xl font-bold text-primary">{visits.length}</dd>
              </div>
              {restaurant.rating > 0 && (
                <div className="flex flex-col-reverse">
                  <dt className="text-sm text-brown-mid">Avg rating</dt>
                  <dd className="font-display text-3xl font-bold text-primary">{restaurant.rating.toFixed(1)}</dd>
                </div>
              )}
            </dl>
          )}
          {!place.isWishlist && (
            <Link href={`/place/${info.id}/visit`} className="btn-primary mt-6 w-full">
              <Plus size={19} aria-hidden /> New Visit
            </Link>
          )}
        </header>

        <div className="mt-8 divide-y divide-line border-t border-line">
          {visits.map((v) => (
            <Visit key={v.id} place={v} onEdit={() => { setEditingId(v.id); window.scrollTo(0, 0); }} onDelete={() => confirmDelete(v)} />
          ))}
        </div>
      </div>
    </div>
  );
}
