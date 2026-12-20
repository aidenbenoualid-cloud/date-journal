'use client';
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Category, MenuItem } from '../types';
import { categoryOf } from '../lib/categories';
import CategoryPicker from './CategoryPicker';

interface Props {
  items: MenuItem[];
  placeCategory: Category;
  onChange?: (items: MenuItem[]) => void; // leave out for a read-only list
}

export default function MenuItems({ items, placeCategory, onChange }: Props) {
  const [name, setName] = useState('');
  const [score, setScore] = useState('');
  const [picked, setPicked] = useState<Category | null>(null);

  function add() {
    const t = name.trim();
    if (!t || !onChange) return;
    const val = parseFloat(score);
    const hasRating = !isNaN(val) && val >= 0 && val <= 10;
    onChange([
      ...items,
      { id: Date.now().toString(), name: t, ...(hasRating && { rating: val }), category: picked ?? placeCategory },
    ]);
    setName('');
    setScore('');
    setPicked(null);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      add();
    }
  }

  return (
    <div>
      {items.length > 0 && (
        <ul className="panel divide-y divide-line px-5">
          {items.map((m) => {
            const { icon: Icon, color, label } = categoryOf(m.category ?? placeCategory);
            return (
              <li key={m.id} className="flex items-center gap-3 py-3.5">
                <Icon size={18} strokeWidth={1.75} color={color} className="flex-shrink-0" aria-label={label} />
                <span className="min-w-0 flex-1 break-words text-[15px] text-brown-dark">{m.name}</span>
                {m.rating !== undefined && (
                  <span className="flex-shrink-0 tabular-nums">
                    <span className="font-display text-lg font-semibold text-brown-dark">{m.rating}</span>
                    <span className="text-xs text-brown-light">/10</span>
                  </span>
                )}
                {onChange && (
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((x) => x.id !== m.id))}
                    aria-label={`Remove ${m.name}`}
                    className="-mr-2 p-2 text-brown-light transition hover:text-primary"
                  >
                    <X size={16} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {onChange && (
        <div className={items.length > 0 ? 'mt-3' : ''}>
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Dish"
              aria-label="Dish name"
              className="field min-w-0 flex-1"
            />
            <input
              type="number"
              inputMode="decimal"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="/10"
              aria-label="Score out of 10"
              min="0"
              max="10"
              step="0.001"
              className="field !w-20 flex-shrink-0 !px-3 text-center"
            />
            <button type="button" onClick={add} aria-label="Add dish" className="btn-primary flex-shrink-0 !px-4 !py-0">
              <Plus size={20} />
            </button>
          </div>
          {name.trim() && (
            <div className="mt-3">
              <CategoryPicker value={picked ?? placeCategory} onChange={setPicked} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
