'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Share, Trash2, X } from 'lucide-react';
import { PRICE, categoryOf } from '../lib/categories';
import { fmtDate } from '../lib/dates';
import { Place } from '../types';
import MenuItems from './MenuItems';
import StarRating from './StarRating';
import { IconButton } from './ui';

// Emoji are only used in the shared text message
const SHARE_ICONS: Record<string, string> = {
  restaurant: '🍽️', coffee: '☕', bakery: '🥐',
  bar: '🍸', dessert: '🍰', brunch: '🥞', other: '📍',
};

const LONG_DATE = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } as const;

interface Props {
  place: Place;
  onEdit: () => void;
  onDelete: () => void;
}

export default function Visit({ place, onEdit, onDelete }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const photoCount = place.photoUrls.length;
  const isEmpty = place.menuItems.length === 0 && !place.notes && photoCount === 0;

  async function handleShare() {
    const catIcon = SHARE_ICONS[place.category];
    const priceStr = PRICE[place.priceRange];
    const stars = place.rating > 0 ? '⭐'.repeat(place.rating) : null;

    const lines: string[] = [
      `${catIcon} ${place.name}`,
      `${place.category.charAt(0).toUpperCase() + place.category.slice(1)} · ${priceStr}`,
      `📍 ${place.address}`,
      !place.isWishlist && stars ? `${stars} (${place.rating}/5)` : '',
      !place.isWishlist ? `📅 ${fmtDate(place.visitDate, LONG_DATE)}` : '✨ On our wishlist',
      place.menuItems.length > 0
        ? `\nWhat we ordered:\n${place.menuItems.map((m) => `• ${m.name}${m.rating !== undefined ? ` — ${m.rating}/10` : ''}`).join('\n')}`
        : '',
      `\nTry the date journal for yourself: ${window.location.origin}`,
    ].filter(Boolean);

    const text = lines.join('\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: place.name, text });
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        await navigator.clipboard.writeText(text);
        alert('Copied to clipboard!');
      }
    } else {
      await navigator.clipboard.writeText(text);
      alert('Copied to clipboard!');
    }
  }

  return (
    <section id={`visit-${place.id}`} className="scroll-mt-20 py-8">
      {/* Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brown-dark/95"
          onClick={() => setLightboxIndex(null)}
        >
          <img
            src={place.photoUrls[lightboxIndex]}
            alt=""
            className="max-h-[85dvh] max-w-[94vw] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <IconButton label="Close" onClick={() => setLightboxIndex(null)} className="absolute right-4 top-4 bg-white/15 text-white hover:bg-white/25">
            <X size={20} />
          </IconButton>
          {photoCount > 1 && (
            <>
              <IconButton
                label="Previous photo"
                onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex - 1 + photoCount) % photoCount); }}
                className="absolute left-4 bg-brown-dark/60 text-white hover:bg-brown-dark"
              >
                <ChevronLeft size={22} />
              </IconButton>
              <IconButton
                label="Next photo"
                onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % photoCount); }}
                className="absolute right-4 bg-brown-dark/60 text-white hover:bg-brown-dark"
              >
                <ChevronRight size={22} />
              </IconButton>
            </>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 pt-1.5">
          <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight text-brown-dark">
            {place.isWishlist ? 'Our plans' : fmtDate(place.visitDate, { month: 'long', day: 'numeric', year: 'numeric' })}
          </h2>
          {!place.isWishlist && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-brown-mid">
              <StarRating value={place.rating} readonly />
              <span>{fmtDate(place.visitDate, { weekday: 'long' })}</span>
              {place.occasion && <span className="font-medium text-amber-600">{place.occasion}</span>}
            </div>
          )}
        </div>
        <div className="-mr-3 flex flex-shrink-0 text-brown-mid">
          <IconButton label="Share" onClick={handleShare} className="!w-10 hover:bg-rose-100"><Share size={18} /></IconButton>
          <IconButton label="Edit" onClick={onEdit} className="!w-10 hover:bg-rose-100"><Pencil size={17} /></IconButton>
          <IconButton label="Delete" onClick={onDelete} className="!w-10 hover:bg-rose-100"><Trash2 size={17} /></IconButton>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {place.menuItems.length > 0 && (
          <div>
            <h3 className="mb-2.5 font-semibold text-brown-dark">What We Ordered</h3>
            <MenuItems items={place.menuItems} placeCategory={place.category} />
          </div>
        )}

        {place.notes && (
          <p className="whitespace-pre-wrap text-[17px] leading-relaxed text-brown-dark">{place.notes}</p>
        )}

        {photoCount > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {place.photoUrls.map((url, i) => (
                <button key={url} onClick={() => setLightboxIndex(i)} aria-label={`Open photo ${i + 1}`} className="aspect-square overflow-hidden rounded-2xl">
                  <img src={url} alt="" className="h-full w-full object-cover transition duration-300 hover:scale-105" />
                </button>
              ))}
            </div>
        )}

        {isEmpty && (
          <button onClick={onEdit} className="btn-quiet w-full">
            <Pencil size={17} aria-hidden /> Add dishes, notes or photos
          </button>
        )}
      </div>
    </section>
  );
}
