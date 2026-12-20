'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight, LocateFixed, Mic, PencilLine, Sparkles, Square, Video } from 'lucide-react';
import { useCoupleCode } from '../hooks/useCoupleCode';
import { addPlace, uploadPhoto, geocodeAddress } from '../lib/places';
import CategoryPicker from './CategoryPicker';
import StarRating from './StarRating';
import PhotoUpload from './PhotoUpload';
import MenuItems from './MenuItems';
import PlaceSearchInput from './PlaceSearchInput';
import { Chip, Spinner, Toggle } from './ui';
import { CATEGORIES } from '../lib/categories';
import { today } from '../lib/dates';
import { LatLon, addressAt, getLocation } from '../lib/search';
import { Category, MenuItem, Place, PriceRange } from '../types';

const PRICES: { value: PriceRange; label: string }[] = [
  { value: 1, label: '$' }, { value: 2, label: '$$' },
  { value: 3, label: '$$$' }, { value: 4, label: '$$$$' },
];
const OCCASIONS = ['Date night', 'Anniversary', 'Birthday', 'Celebration', 'Casual'];

type Mode = 'picker' | 'voice' | 'video' | 'processing' | 'form';

// With a restaurant, this logs another visit to it instead of a new place
export default function AddPlaceForm({ restaurant }: { restaurant?: Place }) {
  const { coupleCode } = useCoupleCode();

  const [mode, setMode] = useState<Mode>('picker');
  const [aiTranscript, setAiTranscript] = useState('');
  const [aiError, setAiError] = useState('');
  const [processingMsg, setProcessingMsg] = useState('');

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const speechRecRef = useRef<any>(null);

  // Video state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('');
  const [videoProcessing, setVideoProcessing] = useState(false);
  const [videoProgress, setVideoProgress] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [name, setName] = useState(restaurant?.name ?? '');
  const [address, setAddress] = useState(restaurant?.address ?? '');
  const [category, setCategory] = useState<Category>(restaurant?.category ?? 'restaurant');
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [priceRange, setPriceRange] = useState<PriceRange>(restaurant?.priceRange ?? 2);
  const [occasion, setOccasion] = useState('');
  const [isWishlist, setIsWishlist] = useState(false);
  const [visitDate, setVisitDate] = useState(today());
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [resolvedGeo, setResolvedGeo] = useState<{ latitude: number; longitude: number; address: string } | null>(
    restaurant && (restaurant.latitude !== 0 || restaurant.longitude !== 0)
      ? { latitude: restaurant.latitude, longitude: restaurant.longitude, address: restaurant.address }
      : null,
  );
  const [userLocation, setUserLocation] = useState<LatLon | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  useEffect(() => {
    if (restaurant) return;
    getLocation().then(setUserLocation, () => {});
  }, []);

  function applyAddress(text: string, at: LatLon) {
    setAddress(text);
    setResolvedGeo({ latitude: at.lat, longitude: at.lon, address: text });
    setLocationError('');
  }

  async function fillCurrentLocation() {
    setLocating(true);
    setLocationError('');
    try {
      const here = await getLocation({ enableHighAccuracy: true, timeout: 10_000 });
      setUserLocation(here);
      applyAddress(await addressAt(here), here);
    } catch (err: any) {
      setLocationError(err?.code === 1 ? 'Location access is off for this site.' : 'Couldn’t find your location. Try again.');
    } finally {
      setLocating(false);
    }
  }

  // ── AI helpers ──────────────────────────────────────────────────────────────

  function prefillForm(data: any) {
    const itemCategory = restaurant?.category ?? (CATEGORIES.includes(data.category) ? data.category : 'restaurant');
    if (!restaurant) {
      if (data.name) setName(data.name);
      if (data.address) setAddress(data.address);
      setCategory(itemCategory);
      if (data.priceRange) setPriceRange(Math.min(4, Math.max(1, data.priceRange)) as PriceRange);
    }
    if (data.rating && data.rating > 0) setRating(Math.min(5, Math.max(0, data.rating)));
    if (data.notes) setNotes(data.notes);
    if (data.occasion) setOccasion(data.occasion);
    if (Array.isArray(data.menuItems) && data.menuItems.length > 0) {
      setMenuItems(
        data.menuItems.map((m: any, i: number) => ({
          id: Date.now().toString() + i,
          name: (m.name ?? '').replace(/\b\w/g, (c: string) => c.toUpperCase()),
          ...(m.rating !== undefined && m.rating !== null && { rating: m.rating }),
          category: itemCategory,
        })).filter((m: MenuItem) => m.name),
      );
    }
  }

  async function sendToAI(audioBlob?: Blob, transcript?: string) {
    setMode('processing');
    setProcessingMsg(audioBlob ? 'Transcribing your review…' : 'Reading your review…');

    try {
      let body: FormData | string;
      let headers: Record<string, string> = {};

      if (audioBlob) {
        const fd = new FormData();
        fd.append('audio', audioBlob, 'recording.webm');
        if (transcript) fd.append('transcript', transcript);
        body = fd;
      } else {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify({ transcript });
      }

      setProcessingMsg('Filling in your journal entry…');
      const res = await fetch('/api/ai-entry', { method: 'POST', headers, body });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error ?? 'AI processing failed');

      setAiTranscript(data.transcript ?? transcript ?? '');
      prefillForm(data);
      setMode('form');
    } catch (err: any) {
      setAiError(err.message ?? 'Something went wrong. Try again or fill it in manually.');
      setMode('picker');
    }
  }

  // ── Voice recording ──────────────────────────────────────────────────────────

  async function startRecording() {
    setLiveTranscript('');
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.start(250);
      setIsRecording(true);

      // Web Speech API for live transcript display
      const SpeechRecognition = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-US';
        let final = '';
        rec.onresult = (event: any) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) final += event.results[i][0].transcript + ' ';
            else interim += event.results[i][0].transcript;
          }
          setLiveTranscript(final + interim);
        };
        rec.start();
        speechRecRef.current = rec;
      }
    } catch {
      alert('Microphone access is required for voice entry.');
    }
  }

  function stopRecording() {
    setIsRecording(false);
    speechRecRef.current?.stop();
    speechRecRef.current = null;

    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    recorder.stop();
    recorder.stream.getTracks().forEach((t) => t.stop());

    recorder.onstop = () => {
      const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      sendToAI(blob, liveTranscript);
    };
  }

  // ── Video processing ─────────────────────────────────────────────────────────

  function handleVideoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(file);
    setVideoPreviewUrl(URL.createObjectURL(file));
    e.target.value = '';
  }

  async function processVideo() {
    if (!videoFile) return;
    setVideoProcessing(true);
    setVideoProgress('Loading video…');

    try {
      const audioBlob = await extractAudioFromVideo(videoFile, setVideoProgress);
      await sendToAI(audioBlob);
    } catch (err: any) {
      alert(err.message ?? 'Could not process video. Try again.');
      setVideoProcessing(false);
      setVideoProgress('');
    }
  }

  // ── Form helpers ─────────────────────────────────────────────────────────────

  function handleAddPhotos(files: File[]) {
    setPhotoFiles((prev) => [...prev, ...files]);
    const previews = files.map((f) => URL.createObjectURL(f));
    setPhotoPreviews((prev) => [...prev, ...previews]);
  }

  function handleRemovePhoto(i: number) {
    URL.revokeObjectURL(photoPreviews[i]);
    setPhotoFiles((prev) => prev.filter((_, idx) => idx !== i));
    setPhotoPreviews((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !address.trim() || !coupleCode) return;
    setSaving(true);

    try {
      setStatus('Finding location…');
      const geo = resolvedGeo ?? await geocodeAddress(name, address);

      const photoUrls: string[] = [];
      if (photoFiles.length > 0) {
        setStatus(`Uploading ${photoFiles.length} photo${photoFiles.length > 1 ? 's' : ''}…`);
        for (const file of photoFiles) {
          photoUrls.push(await uploadPhoto(coupleCode, '', file));
        }
      }

      setStatus('Saving…');
      await addPlace(coupleCode, {
        name: name.trim(),
        category,
        address: geo?.address ?? address.trim(),
        latitude: geo?.latitude ?? 0,
        longitude: geo?.longitude ?? 0,
        visitDate,
        rating: isWishlist ? 0 : rating,
        notes: notes.trim(),
        menuItems,
        photoUrls,
        priceRange,
        occasion: occasion.trim(),
        isWishlist,
        ...(restaurant?.isFavorite && { isFavorite: true }),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    } catch (err: any) {
      alert(err.message || 'Something went wrong saving the place.');
      setSaving(false);
      setStatus('');
      return;
    }

    window.location.replace('/journal');
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  function leaveVoice() {
    setMode('picker');
    setIsRecording(false);
    speechRecRef.current?.stop();
    const recorder = mediaRecorderRef.current;
    if (recorder?.state === 'recording') recorder.stop();
    recorder?.stream.getTracks().forEach((t) => t.stop());
  }

  function clearVideo() {
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoFile(null);
    setVideoPreviewUrl('');
  }

  const title = restaurant ? 'New Visit' : 'Add a Place';

  if (mode === 'picker') {
    const options = [
      { mode: 'voice' as const, icon: Mic, title: 'Say it', hint: 'Talk about the meal' },
      { mode: 'video' as const, icon: Video, title: 'Use a video', hint: 'Upload your review' },
      { mode: 'form' as const, icon: PencilLine, title: 'Type it', hint: 'Fill in the form' },
    ];
    return (
      <Screen title={title} subtitle={restaurant?.name} back={<Link href={restaurant ? `/place/${restaurant.id}` : '/journal'} aria-label="Back" className={backCls}><ArrowLeft size={22} /></Link>}>
        {aiError && (
          <p role="alert" className="mb-5 rounded-2xl bg-rose-100 p-4 text-sm font-medium text-primary-dark">{aiError}</p>
        )}
        <div className="space-y-3">
          {options.map(({ mode: m, icon: Icon, title, hint }) => (
            <button
              key={m}
              onClick={() => { setAiError(''); setMode(m); }}
              className="panel flex w-full items-center gap-4 p-5 text-left transition hover:border-rose-300 active:scale-[0.98]"
            >
              <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-primary">
                <Icon size={24} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="flex-1">
                <span className="section-title block">{title}</span>
                <span className="text-sm text-brown-mid">{hint}</span>
              </span>
              <ChevronRight size={20} className="text-brown-light" aria-hidden />
            </button>
          ))}
        </div>
      </Screen>
    );
  }

  if (mode === 'voice') {
    return (
      <Screen title={isRecording ? 'Listening…' : 'Say it'} back={<BackButton onClick={leaveVoice} />}>
        <div className="flex flex-col items-center">
          <p className={`text-center text-lg leading-relaxed ${liveTranscript ? 'max-h-60 overflow-y-auto text-brown-dark' : 'text-brown-mid'}`}>
            {liveTranscript || 'Where you went, what you ordered, and what you’d rate it.'}
          </p>
          <div className="relative mt-14 h-28 w-28">
            {isRecording && <span className="absolute inset-0 animate-ping rounded-full bg-primary/25" aria-hidden />}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              aria-label={isRecording ? 'Stop recording' : 'Start recording'}
              className="relative flex h-28 w-28 items-center justify-center rounded-full bg-primary text-white shadow-float transition hover:bg-primary-dark active:scale-95"
            >
              {isRecording ? <Square size={32} className="fill-white" /> : <Mic size={40} strokeWidth={1.75} />}
            </button>
          </div>
          <p className="mt-6 font-semibold text-brown-mid">{isRecording ? 'Tap when you’re done' : 'Tap to start'}</p>
        </div>
      </Screen>
    );
  }

  if (mode === 'video') {
    return (
      <Screen title="Use a video" back={videoProcessing ? undefined : <BackButton onClick={() => { clearVideo(); setMode('picker'); }} />}>
        {videoFile ? (
          <video src={videoPreviewUrl} className="max-h-80 w-full rounded-3xl bg-brown-dark object-contain" controls />
        ) : (
          <button
            onClick={() => videoInputRef.current?.click()}
            className="flex h-56 w-full flex-col items-center justify-center gap-3 rounded-3xl bg-rose-100/70 font-semibold text-primary transition hover:bg-rose-100"
          >
            <Video size={34} strokeWidth={1.75} aria-hidden />
            Choose a video
          </button>
        )}

        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={handleVideoSelected}
        />

        {videoFile && !videoProcessing && (
          <div className="mt-4 flex gap-3">
            <button onClick={clearVideo} className="btn-quiet flex-1">Change</button>
            <button onClick={processVideo} className="btn-primary flex-1">Fill in my entry</button>
          </div>
        )}

        {videoProcessing && (
          <div className="mt-8 flex flex-col items-center gap-3" role="status">
            <Spinner size={32} />
            <p className="font-medium text-brown-mid">{videoProgress || 'Processing…'}</p>
          </div>
        )}
      </Screen>
    );
  }

  if (mode === 'processing') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 text-center" role="status">
        <Spinner />
        <p className="section-title mt-6">{processingMsg}</p>
      </div>
    );
  }

  // ── Form ─────────────────────────────────────────────────────────────────────

  return (
    <Screen title={title} subtitle={restaurant?.name} back={<BackButton onClick={() => setMode('picker')} />}>
      {aiTranscript && (
        <div className="mb-8 rounded-3xl bg-rose-100/70 p-5">
          <p className="flex items-center gap-2 font-semibold text-primary-dark">
            <Sparkles size={17} aria-hidden /> Filled in for you. Check it over before saving.
          </p>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-brown-mid">“{aiTranscript.trim()}”</p>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {!restaurant && (
          <>
            <Toggle label="Add to wishlist" checked={isWishlist} onChange={setIsWishlist} />

            <Field label="Name">
              <PlaceSearchInput
                label="Name"
                value={name}
                placeholder="Le Petit Café"
                venuesOnly
                location={userLocation}
                onChange={setName}
                onSelect={(r) => {
                  setName(r.name);
                  applyAddress(r.address, r);
                  if (r.category) setCategory(r.category);
                }}
              />
            </Field>

            <Field label="Address">
              <PlaceSearchInput
                label="Address"
                value={address}
                placeholder="Street or neighborhood"
                location={userLocation}
                onChange={(text) => { setAddress(text); setResolvedGeo(null); }}
                onSelect={(r) => {
                  applyAddress(r.address, r);
                  if (r.name && !name.trim()) setName(r.name);
                }}
              />
              <button
                type="button"
                onClick={fillCurrentLocation}
                disabled={locating}
                className="mt-1 flex items-center gap-2 py-2 text-[15px] font-semibold text-primary disabled:opacity-60"
              >
                <LocateFixed size={17} aria-hidden />
                {locating ? 'Finding you…' : 'Use current location'}
              </button>
              {locationError && <p role="alert" className="text-sm text-brown-mid">{locationError}</p>}
            </Field>

            <Field label="Category">
              <CategoryPicker value={category} onChange={setCategory} />
            </Field>

            <Field label="Price">
              <div className="flex rounded-2xl border border-line bg-white p-1">
                {PRICES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={priceRange === p.value}
                    onClick={() => setPriceRange(p.value)}
                    className={`flex-1 rounded-xl py-2.5 font-semibold transition-colors ${
                      priceRange === p.value ? 'bg-primary text-white' : 'text-brown-mid hover:text-brown-dark'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </Field>

          </>
        )}

        {!isWishlist && (
          <>
            <Field label="Visit Date">
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                max={today()}
                aria-label="Visit date"
                className="field"
              />
            </Field>
            <Field label="Rating">
              <StarRating value={rating} onChange={setRating} size="lg" />
            </Field>
          </>
        )}

        <Field label="What We Ordered">
          <MenuItems items={menuItems} placeCategory={category} onChange={setMenuItems} />
        </Field>

        <Field label="Occasion">
          <div className="mb-3 flex flex-wrap gap-2">
            {OCCASIONS.map((occ) => (
              <Chip key={occ} active={occasion === occ} onClick={() => setOccasion(occasion === occ ? '' : occ)}>{occ}</Chip>
            ))}
          </div>
          <input
            type="text"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            placeholder="Something else"
            aria-label="Occasion"
            className="field"
          />
        </Field>

        <Field label="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What made it special?"
            aria-label="Notes"
            rows={4}
            className="field resize-none"
          />
        </Field>

        <Field label="Photos">
          <PhotoUpload previews={photoPreviews} onAdd={handleAddPhotos} onRemove={handleRemovePhoto} />
        </Field>

        <button type="submit" disabled={saving} className="btn-primary w-full !py-4 text-base shadow-float">
          {saving ? status || 'Saving…' : isWishlist ? 'Add to Wishlist' : restaurant ? 'Save Visit' : 'Save Place'}
        </button>
      </form>
    </Screen>
  );
}

// ── Audio extraction from video ────────────────────────────────────────────────

async function extractAudioFromVideo(
  videoFile: File,
  onProgress: (msg: string) => void,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const videoEl = document.createElement('video');
    videoEl.src = URL.createObjectURL(videoFile);
    videoEl.volume = 0; // silent playback — audio is routed internally

    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaElementSource(videoEl);
    const dest = audioCtx.createMediaStreamDestination();
    source.connect(dest);

    const recorder = new MediaRecorder(dest.stream, { mimeType: 'audio/webm' });
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

    recorder.onstop = () => {
      audioCtx.close();
      URL.revokeObjectURL(videoEl.src);
      resolve(new Blob(chunks, { type: 'audio/webm' }));
    };

    videoEl.onloadedmetadata = () => {
      const duration = Math.round(videoEl.duration);
      onProgress(`Listening to your ${duration}s video…`);
      recorder.start(500);
      videoEl.play().catch(reject);
    };

    videoEl.onended = () => {
      recorder.stop();
      onProgress('Sending to AI…');
    };

    videoEl.onerror = () => reject(new Error('Could not load the video file.'));

    videoEl.load();
  });
}

// ── Shared components ──────────────────────────────────────────────────────────

const backCls = '-ml-3 mb-4 flex h-11 w-11 items-center justify-center rounded-full text-brown-dark hover:bg-rose-100';

function BackButton({ onClick }: { onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-label="Back" className={backCls}><ArrowLeft size={22} /></button>;
}

function Screen({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-cream">
      <div className="mx-auto max-w-xl px-5 pb-16" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' }}>
        {back ?? <div className="mb-4 h-11" />}
        <header className="mb-8">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="mt-2 text-lg font-medium text-primary">{subtitle}</p>}
        </header>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 font-display text-lg font-semibold tracking-tight text-brown-dark">{label}</h2>
      {children}
    </section>
  );
}
