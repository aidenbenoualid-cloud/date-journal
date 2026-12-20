'use client';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { Place } from '../types';
import StarRating from './StarRating';
import { CategoryTile, IconButton } from './ui';
import { useCoupleCode } from '../hooks/useCoupleCode';
import { setFavorite } from '../lib/places';
import { formatMiles } from '../lib/search';
import { Restaurant } from '../lib/visits';
import { PRICE, categoryOf } from '../lib/categories';
import { fmtDate } from '../lib/dates';

export default function PlaceCard({ place, restaurant, miles }: { place: Place; restaurant?: Restaurant; miles?: number }) {
  const { coupleCode } = useCoupleCode();
  const { label, color, icon: Icon } = categoryOf(place.category);
  const [firstDish, ...otherDishes] = place.menuItems;

  const visits = restaurant?.visits ?? [place];
  const visitNumber = visits.length - visits.findIndex((v) => v.id === place.id);
  const isFavorite = restaurant?.isFavorite ?? !!place.isFavorite;

  function toggleFavorite() {
    if (!coupleCode) return;
    setFavorite(coupleCode, visits, !isFavorite);
  }

  return (
    <article className="relative flex items-start gap-4 px-4 py-4 transition-colors hover:bg-rose-50/60">
      {place.isWishlist ? (
        <CategoryTile category={place.category} />
      ) : (
        <div className="w-12 flex-shrink-0 rounded-2xl bg-rose-100/70 py-1.5 text-center">
          <p className="font-display text-xl font-bold leading-tight text-primary">
            {fmtDate(place.visitDate, { day: 'numeric' })}
          </p>
          <p className="text-[11px] font-medium leading-tight text-brown-mid">
            {fmtDate(place.visitDate, { weekday: 'short' })}
          </p>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <h3 className="truncate pr-9 font-display text-lg font-semibold leading-snug tracking-tight text-brown-dark">
          <Link href={`/place/${place.id}`} className="after:absolute after:inset-0">{place.name}</Link>
        </h3>
        <p className="truncate pr-9 text-sm text-brown-light">{place.address}</p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-brown-mid">
          {!place.isWishlist && <StarRating value={place.rating} readonly size="sm" />}
          <span className="inline-flex items-center gap-1">
            {!place.isWishlist && <Icon size={14} color={color} aria-hidden />}
            {label}
          </span>
          <span>{PRICE[place.priceRange]}</span>
          {miles !== undefined && <span className="font-semibold text-primary">{formatMiles(miles)}</span>}
          {visits.length > 1 && <span>Visit {visitNumber}</span>}
          {place.occasion && <span className="font-medium text-amber-600">{place.occasion}</span>}
        </div>

        {firstDish && (
          <p className="mt-1.5 truncate text-[13px] text-brown-mid">
            {firstDish.name}
            {firstDish.rating !== undefined && <span className="font-semibold text-brown-dark"> {firstDish.rating}</span>}
            {otherDishes.length > 0 && <span className="text-brown-light"> +{otherDishes.length} more</span>}
          </p>
        )}
      </div>

      <IconButton
        label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        onClick={toggleFavorite}
        className="absolute right-2 top-2 z-10"
      >
        <Star
          size={20}
          strokeWidth={1.75}
          className={isFavorite ? 'fill-primary text-primary' : 'text-rose-300'}
          aria-hidden
        />
      </IconButton>
    </article>
  );
}
