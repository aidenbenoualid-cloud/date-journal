'use client';
import { useState } from 'react';
import { updatePlace, uploadPhoto } from '../lib/places';
import { today } from '../lib/dates';
import { Place } from '../types';
import MenuItems from './MenuItems';
import PhotoUpload from './PhotoUpload';
import StarRating from './StarRating';
import { Toggle } from './ui';

interface Props {
  place: Place;
  coupleCode: string;
  onClose: () => void;
}

export default function VisitEditor({ place, coupleCode, onClose }: Props) {
  const [saving, setSaving] = useState(false);
  const [rating, setRating] = useState(place.rating);
  const [notes, setNotes] = useState(place.notes);
  const [menuItems, setMenuItems] = useState(place.menuItems);
  const [remoteUrls, setRemoteUrls] = useState(place.photoUrls);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [isWishlist, setIsWishlist] = useState(place.isWishlist);
  const [visitDate, setVisitDate] = useState(place.isWishlist ? today() : place.visitDate);

  async function handleSave() {
    if (!isWishlist && !visitDate) {
      alert('Pick a visit date.');
      return;
    }
    setSaving(true);
    try {
      const uploaded: string[] = [];
      for (const file of newFiles) {
        uploaded.push(await uploadPhoto(coupleCode, place.id, file));
      }
      await updatePlace(coupleCode, place.id, {
        rating: isWishlist ? 0 : rating,
        notes,
        menuItems,
        photoUrls: [...remoteUrls, ...uploaded],
        isWishlist,
        ...(!isWishlist && { visitDate, visitDateChecked: true }),
      });
      onClose();
    } catch (err: any) {
      alert(err.message);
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

  return (
    <div className="min-h-dvh bg-cream">
      <div className="sticky top-0 z-20 bg-cream/90 backdrop-blur-lg" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5">
          <button onClick={onClose} disabled={saving} className="py-2 font-semibold text-brown-mid">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary !rounded-full !py-2.5">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-8 px-5 pb-16 pt-4">
        <h1 className="page-title break-words">{place.name}</h1>

        {place.isWishlist && (
          <Toggle label="We’ve been here" checked={!isWishlist} onChange={(visited) => setIsWishlist(!visited)} />
        )}

        {!isWishlist && (
          <>
            <Section title="Visit Date">
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                max={today()}
                aria-label="Visit date"
                className="field"
              />
            </Section>
            <Section title="Rating">
              <StarRating value={rating} onChange={setRating} size="lg" />
            </Section>
          </>
        )}

        <Section title="What We Ordered">
          <MenuItems items={menuItems} placeCategory={place.category} onChange={setMenuItems} />
        </Section>

        <Section title="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How was it?"
            aria-label="Notes"
            rows={4}
            className="field resize-none"
          />
        </Section>

        <Section title="Photos">
          <PhotoUpload previews={[...remoteUrls, ...newPreviews]} onAdd={handleAddPhotos} onRemove={handleRemovePhoto} />
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 font-display text-lg font-semibold tracking-tight text-brown-dark">{title}</h2>
      {children}
    </section>
  );
}
