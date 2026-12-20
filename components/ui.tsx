'use client';
import { Heart, type LucideIcon } from 'lucide-react';
import { categoryOf } from '../lib/categories';

export function Chip({ active, onClick, children, className = '' }: {
  active: boolean; onClick: () => void; children: React.ReactNode; className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-10 flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition active:scale-95 ${className} ${
        active
          ? 'border-primary bg-primary text-white'
          : 'border-line bg-white text-brown-mid hover:border-rose-300'
      }`}
    >
      {children}
    </button>
  );
}

export function CategoryChip({ category, active, onClick }: {
  category: string; active: boolean; onClick: () => void;
}) {
  const { label, color, icon: Icon } = categoryOf(category);
  return (
    <Chip active={active} onClick={onClick}>
      <Icon size={16} color={active ? '#fff' : color} aria-hidden />
      {label}
    </Chip>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2 py-1">{children}</div>;
}

export function CategoryTile({ category, size = 48 }: { category: string; size?: number }) {
  const { color, icon: Icon } = categoryOf(category);
  return (
    <span
      className="flex flex-shrink-0 items-center justify-center rounded-2xl"
      style={{ width: size, height: size, backgroundColor: color + '1C', color }}
    >
      <Icon size={size * 0.45} strokeWidth={1.75} aria-hidden />
    </span>
  );
}

export function IconButton({ label, onClick, children, className = '' }: {
  label: string; onClick?: (e: React.MouseEvent) => void; children: React.ReactNode; className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full transition active:scale-90 ${className}`}
    >
      {children}
    </button>
  );
}

export function Toggle({ label, checked, onChange }: {
  label: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <label className="panel flex cursor-pointer items-center justify-between px-5 py-4">
      <span className="font-semibold text-brown-dark">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span className="relative h-7 w-12 rounded-full bg-rose-200 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20" />
    </label>
  );
}

export function EmptyState({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-primary">
        <Icon size={26} strokeWidth={1.75} aria-hidden />
      </span>
      <p className="section-title">{title}</p>
      {hint && <p className="mt-1.5 max-w-xs text-sm text-brown-mid">{hint}</p>}
    </div>
  );
}

export function Loading({ full = false }: { full?: boolean }) {
  return (
    <div className={`flex items-center justify-center ${full ? 'min-h-dvh bg-cream' : 'py-24'}`} role="status" aria-label="Loading">
      <Heart size={30} className="animate-pulse fill-primary text-primary" aria-hidden />
    </div>
  );
}

export function Spinner({ size = 40 }: { size?: number }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-[3px] border-rose-200 border-t-primary"
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}
