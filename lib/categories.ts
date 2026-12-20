import {
  CakeSlice, Coffee, Croissant, EggFried, MapPin, Martini, Utensils, type LucideIcon,
} from 'lucide-react';
import { Category } from '../types';

export const CATEGORY: Record<Category, { label: string; color: string; icon: LucideIcon }> = {
  restaurant: { label: 'Restaurant', color: '#C4614A', icon: Utensils },
  coffee: { label: 'Coffee', color: '#8B5E3C', icon: Coffee },
  bakery: { label: 'Bakery', color: '#BF8F35', icon: Croissant },
  bar: { label: 'Bar', color: '#5E6FA8', icon: Martini },
  dessert: { label: 'Dessert', color: '#C4618A', icon: CakeSlice },
  brunch: { label: 'Brunch', color: '#5F935F', icon: EggFried },
  other: { label: 'Other', color: '#8B7E72', icon: MapPin },
};

export const CATEGORIES = Object.keys(CATEGORY) as Category[];

export const categoryOf = (c: string) => CATEGORY[c as Category] ?? CATEGORY.other;

export const PRICE = ['', '$', '$$', '$$$', '$$$$'];
