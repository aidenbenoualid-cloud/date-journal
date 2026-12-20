'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, BookOpen, Heart, Map, Plus } from 'lucide-react';

const links = [
  { href: '/map', label: 'Map', icon: Map },
  { href: '/journal', label: 'Journal', icon: BookOpen },
  { href: '/place/add', label: 'Add', icon: Plus, isAdd: true },
  { href: '/wishlist', label: 'Wishlist', icon: Bookmark },
  { href: '/stats', label: 'Us', icon: Heart },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile floating bar */}
      <nav
        className="fixed inset-x-4 z-50 mx-auto flex max-w-md items-center justify-around rounded-[1.75rem] border border-line bg-white/90 px-2 py-2 shadow-float backdrop-blur-xl md:hidden"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 0.75rem)' }}
      >
        {links.map(({ href, label, icon: Icon, isAdd }) => {
          const active = pathname === href;
          return isAdd ? (
            <Link
              key={href}
              href={href}
              aria-label="Add a place"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white transition active:scale-90"
            >
              <Icon size={24} aria-hidden />
            </Link>
          ) : (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex w-16 flex-col items-center gap-1 py-1 text-[11px] font-semibold transition-colors ${
                active ? 'text-primary' : 'text-brown-light'
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.25 : 1.75} className={active ? 'fill-primary/15' : ''} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Desktop sidebar */}
      <nav className="fixed inset-y-0 left-0 z-50 hidden w-56 flex-col border-r border-line bg-white px-4 py-8 md:flex">
        <p className="px-3 font-display text-2xl font-bold leading-[1.05] tracking-tight text-brown-dark">
          Our Food<br />Journal
        </p>
        <div className="mt-10 flex flex-col gap-1">
          {links.filter((l) => !l.isAdd).map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-semibold transition-colors ${
                  active ? 'bg-rose-100/70 text-primary' : 'text-brown-mid hover:bg-rose-50'
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                {label}
              </Link>
            );
          })}
        </div>
        <Link href="/place/add" className="btn-primary mt-6">
          <Plus size={18} aria-hidden /> Add a place
        </Link>
      </nav>
    </>
  );
}
