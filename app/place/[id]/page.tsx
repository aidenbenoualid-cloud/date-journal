'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, MapPin, PartyPopper, Pencil, Share, Star, Trash2, X } from 'lucide-react';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import { updatePlace, deletePlace, uploadPhoto } from '../../../lib/places';
import StarRating from '../../../components/StarRating';
import PhotoUpload from '../../../components/PhotoUpload';
import MenuItems from '../../../components/MenuItems';
import { IconButton, Loading, Toggle } from '../../../components/ui';
import { PRICE, categoryOf } from '../../../lib/categories';
import { fmtDate, today } from '../../../lib/dates';
import { MenuItem } from '../../../types';

// Emoji are only used in the shared text message
const SHARE_ICONS: Record<string, string> = {
  restaurant: '🍽️', coffee: '☕', bakery: '🥐',
  bar: '🍸', dessert: '🍰', brunch: '🥞', other: '📍',
};

const LONG_DATE = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } as const;

export default function PlaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { coupleCode } = useCoupleCode();
  const { places } = usePlaces(coupleCode);
  const router = useRouter();

  const place = places.find((p) => p.id === id);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [remoteUrls, setRemoteUrls] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [editIsWishlist, setEditIsWishlist] = useState(false);
  const [editVisitDate, setEditVisitDate] = useState('');

  useEffect(() => {
    if (place) {
      setRating(place.rating);
      setNotes(place.notes);
      setMenuItems(place.menuItems);
      setRemoteUrls(place.photoUrls);
      setEditIsWishlist(place.isWishlist);
      setEditVisitDate(place.visitDate);
    }
  }, [place]);

  if (!place) {
    return <Loading full />;
  }

  const { label, color, icon: CategoryIcon } = categoryOf(place.category);
  const photoCount = place.photoUrls.length;
  const allPreviews = [...remoteUrls, ...newPreviews];

  async function handleSave() {
    if (!coupleCode || !place) return;
    setSaving(true);
    try {
      const uploaded: string[] = [];
      for (const file of newFiles) {
        uploaded.push(await uploadPhoto(coupleCode, place.id, file));
      }
      await updatePlace(coupleCode, place.id, {
        rating: editIsWishlist ? 0 : rating,
        notes,
        menuItems,
        photoUrls: [...remoteUrls, ...uploaded],
        isWishlist: editIsWishlist,
        visitDate: editVisitDate,
      });
      setNewFiles([]);
      setNewPreviews([]);
      setEditing(false);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleAddPhotos(files: File[]) {
    setNewFiles((p) => [...p, ...files]);
    setNewPreviews((p) => [...p, ...files.map((f) => URL.createObjectURL(f))]);
  }

  function handleRemovePhoto(i: number) {
    if (i < remoteUrls.length) {
      setRemoteUrls((p) => p.filter((_, idx) => idx !== i));
    } else {
      const pi = i - remoteUrls.length;
      URL.revokeObjectURL(newPreviews[pi]);
      setNewFiles((p) => p.filter((_, idx) => idx !== pi));
      setNewPreviews((p) => p.filter((_, idx) => idx !== pi));
    }
  }

  async function handleShare() {
    if (!place) return;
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

  async function confirmDelete() {
    if (!place) return;
    if (confirm(`Remove "${place.name}" from your journal?`)) {
      await deletePlace(coupleCode!, place.id);
      window.location.replace('/journal');
    }
  }

  return (
    <div className="min-h-dvh bg-cream">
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

      {/* Top bar */}
      <div className="sticky top-0 z-20 bg-cream/90 backdrop-blur-lg" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5">
          {editing ? (
            <>
              <button onClick={() => setEditing(false)} className="py-2 font-semibold text-brown-mid">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary !rounded-full !py-2.5">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </>
          ) : (
            <>
              <Link
                href={place.isWishlist ? '/wishlist' : '/journal'}
                aria-label="Back"
                className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full text-brown-dark hover:bg-rose-100"
              >
                <ArrowLeft size={22} />
              </Link>
              <div className="-mr-3 flex text-brown-dark">
                <IconButton
                  label={place.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                  onClick={() => coupleCode && updatePlace(coupleCode, place.id, { isFavorite: !place.isFavorite })}
                  className="hover:bg-rose-100"
                >
                  <Star size={20} className={place.isFavorite ? 'fill-primary text-primary' : ''} />
                </IconButton>
                <IconButton label="Share" onClick={handleShare} className="hover:bg-rose-100"><Share size={20} /></IconButton>
                <IconButton label="Edit" onClick={() => setEditing(true)} className="hover:bg-rose-100"><Pencil size={19} /></IconButton>
                <IconButton label="Delete" onClick={confirmDelete} className="hover:bg-rose-100"><Trash2 size={19} /></IconButton>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-10 px-5 pb-16 pt-4">
        {/* Title block */}
        <header>
          <div className="flex items-center gap-3 text-sm font-medium text-brown-mid">
            <span className="inline-flex items-center gap-1.5">
              <CategoryIcon size={17} color={color} aria-hidden /> {label}
            </span>
            <span>{PRICE[place.priceRange]}</span>
            {place.isWishlist && <span className="rounded-full bg-rose-100 px-3 py-1 text-primary-dark">Wishlist</span>}
          </div>
          <h1 className="mt-2 break-words font-display text-[2.75rem] font-bold leading-none tracking-tight text-brown-dark">{place.name}</h1>
          {!editing && !place.isWishlist && (
            <div className="mt-4"><StarRating value={place.rating} readonly /></div>
          )}
          <ul className="mt-5 space-y-2 text-[15px] text-brown-mid">
            <Fact icon={MapPin}>{place.address}</Fact>
            {!place.isWishlist && <Fact icon={Calendar}>{fmtDate(place.visitDate, LONG_DATE)}</Fact>}
            {place.occasion && <Fact icon={PartyPopper}>{place.occasion}</Fact>}
          </ul>
        </header>

        {/* Wishlist → journal conversion (edit mode only) */}
        {editing && place.isWishlist && (
          <Toggle
            label="We’ve been here"
            checked={!editIsWishlist}
            onChange={(visited) => {
              setEditIsWishlist(!visited);
              if (visited && !editVisitDate) setEditVisitDate(today());
            }}
          />
        )}

        {editing && !editIsWishlist && (
          <>
            {place.isWishlist && (
              <Section title="Visit Date">
                <input
                  type="date"
                  value={editVisitDate}
                  onChange={(e) => setEditVisitDate(e.target.value)}
                  max={today()}
                  aria-label="Visit date"
                  className="field"
                />
              </Section>
            )}
            <Section title="Rating">
              <StarRating value={rating} onChange={setRating} size="lg" />
            </Section>
          </>
        )}

        {(editing || menuItems.length > 0) && (
          <Section title="What We Ordered">
            <MenuItems items={menuItems} placeCategory={place.category} onChange={editing ? setMenuItems : undefined} />
          </Section>
        )}

        {(editing || notes) && (
          <Section title="Notes">
            {editing ? (
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How was it?"
                aria-label="Notes"
                rows={4}
                className="field resize-none"
              />
            ) : (
              <p className="whitespace-pre-wrap text-[17px] leading-relaxed text-brown-dark">{notes}</p>
            )}
          </Section>
        )}

        {editing ? (
          <Section title="Photos">
            <PhotoUpload previews={allPreviews} onAdd={handleAddPhotos} onRemove={handleRemovePhoto} />
          </Section>
        ) : photoCount > 0 && (
          <Section title="Photos">
            <div className="grid grid-cols-3 gap-2">
              {place.photoUrls.map((url, i) => (
                <button key={url} onClick={() => setLightboxIndex(i)} aria-label={`Open photo ${i + 1}`} className="aspect-square overflow-hidden rounded-2xl">
                  <img src={url} alt="" className="h-full w-full object-cover transition duration-300 hover:scale-105" />
                </button>
              ))}
            </div>
          </Section>
        )}

        {!editing && menuItems.length === 0 && !notes && photoCount === 0 && (
          <button onClick={() => setEditing(true)} className="btn-quiet w-full">
            <Pencil size={17} aria-hidden /> Add dishes, notes or photos
          </button>
        )}
      </div>
    </div>
  );
}

function Fact({ icon: Icon, children }: { icon: typeof MapPin; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <Icon size={18} strokeWidth={1.75} className="mt-0.5 flex-shrink-0 text-primary" aria-hidden />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="section-title mb-3">{title}</h2>
      {children}
    </section>
  );
}
