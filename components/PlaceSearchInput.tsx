'use client';
import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { LatLon, SearchResult, formatMiles, milesBetween, searchPlaces } from '../lib/search';
import { categoryOf } from '../lib/categories';
import { Spinner } from './ui';

interface Props {
  label: string;
  value: string;
  placeholder: string;
  venuesOnly?: boolean;
  location: LatLon | null;
  onChange: (text: string) => void;
  onSelect: (result: SearchResult) => void;
}

export default function PlaceSearchInput({ label, value, placeholder, venuesOnly = false, location, onChange, onSelect }: Props) {
  const [query, setQuery] = useState(''); // only what was typed, so filling the field in doesn't search
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) { setResults(null); setSearching(false); return; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      const found = await searchPlaces(text, location, venuesOnly, controller.signal);
      if (controller.signal.aborted) return;
      setResults(found);
      setSearching(false);
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, location, venuesOnly]);

  function choose(result: SearchResult) {
    onSelect(result);
    setQuery('');
    setResults(null);
    setOpen(false);
    inputRef.current?.blur();
  }

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <input
        ref={inputRef}
        required
        type="text"
        value={value}
        onChange={(e) => { onChange(e.target.value); setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        className="field !pr-11"
      />
      {searching && (
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2"><Spinner size={18} /></span>
      )}
      {open && results && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-float">
          {results.length === 0 && <p className="px-4 py-3 text-sm text-brown-mid">No matches</p>}
          {results.map((r) => {
            const Icon = r.category ? categoryOf(r.category).icon : MapPin;
            return (
              <button
                key={`${r.name}${r.lat},${r.lon}`}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-rose-50"
              >
                <Icon size={17} className="flex-shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1">
                  {r.name && <span className="block truncate text-[15px] font-semibold text-brown-dark">{r.name}</span>}
                  <span className={`block truncate ${r.name ? 'text-[13px] text-brown-mid' : 'text-[15px] text-brown-dark'}`}>{r.address}</span>
                </span>
                {location && (
                  <span className="flex-shrink-0 text-[13px] font-semibold text-primary">{formatMiles(milesBetween(location, r))}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
