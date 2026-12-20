'use client';
import { useRef } from 'react';
import { ImagePlus, X } from 'lucide-react';

interface Props {
  previews: string[];      // local object URLs or remote URLs
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
  disabled?: boolean;
}

export default function PhotoUpload({ previews, onAdd, onRemove, disabled }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length) onAdd(files);
    e.target.value = '';
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {previews.map((src, i) => (
        <div key={`${src}-${i}`} className="relative aspect-square overflow-hidden rounded-2xl">
          <img src={src} alt="" className="h-full w-full object-cover" />
          {!disabled && (
            <button
              type="button"
              onClick={() => onRemove(i)}
              aria-label="Remove photo"
              className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-brown-dark/70 text-white transition hover:bg-brown-dark"
            >
              <X size={16} />
            </button>
          )}
        </div>
      ))}
      {!disabled && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl bg-rose-100/70 text-sm font-medium text-primary transition hover:bg-rose-100"
        >
          <ImagePlus size={24} strokeWidth={1.75} aria-hidden />
          Add photo
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
    </div>
  );
}
