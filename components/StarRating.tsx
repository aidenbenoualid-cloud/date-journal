'use client';
import { Star } from 'lucide-react';

interface Props {
  value: number;
  onChange?: (v: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readonly?: boolean;
}

const sizes = { sm: 14, md: 20, lg: 34 };

export default function StarRating({ value, onChange, size = 'md', readonly = false }: Props) {
  const star = (n: number) => (
    <Star
      key={n}
      size={sizes[size]}
      strokeWidth={1.5}
      className={value >= n ? 'fill-amber-400 text-amber-400' : 'fill-rose-100 text-rose-100'}
      aria-hidden
    />
  );

  if (readonly) {
    return (
      <span className="inline-flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map(star)}
      </span>
    );
  }

  return (
    <div className="-ml-1.5 flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange?.(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className="p-1.5 transition active:scale-90"
        >
          {star(n)}
        </button>
      ))}
    </div>
  );
}
