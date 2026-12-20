'use client';
import { Category } from '../types';
import { CATEGORIES } from '../lib/categories';
import { CategoryChip } from './ui';

interface Props {
  value: Category;
  onChange: (c: Category) => void;
}

export default function CategoryPicker({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map((cat) => (
        <CategoryChip key={cat} category={cat} active={cat === value} onClick={() => onChange(cat)} />
      ))}
    </div>
  );
}
