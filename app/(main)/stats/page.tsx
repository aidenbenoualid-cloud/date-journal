'use client';
import { useState } from 'react';
import { Camera, Clock, Flag, Repeat, Star, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCoupleCode } from '../../../hooks/useCoupleCode';
import { usePlaces } from '../../../hooks/usePlaces';
import StarRating from '../../../components/StarRating';
import { CategoryChip, CategoryTile, Chip, ChipRow, Loading } from '../../../components/ui';
import { categoryOf } from '../../../lib/categories';

export default function StatsPage() {
  const { coupleCode, clearCoupleCode } = useCoupleCode();
  const { visited, wishlist, loading } = usePlaces(coupleCode);
  const router = useRouter();
  const [leaderboardCat, setLeaderboardCat] = useState('all');

  const ratedPlaces = visited.filter((p) => p.rating > 0);
  const avgRating = ratedPlaces.length
    ? (ratedPlaces.reduce((s, p) => s + p.rating, 0) / ratedPlaces.length).toFixed(1)
    : '–';

  const catCounts = visited.reduce<Record<string, number>>((acc, p) => {
    acc[p.category] = (acc[p.category] || 0) + 1;
    return acc;
  }, {});
  const sortedCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);

  const favorites = visited.filter((p) => p.isFavorite);
  const first = [...visited].sort((a, b) => a.createdAt - b.createdAt)[0];

  const nameCounts = visited.reduce<Record<string, { count: number; id: string; name: string }>>((acc, p) => {
    const key = p.name.toLowerCase().trim();
    if (!acc[key]) acc[key] = { count: 0, id: p.id, name: p.name };
    acc[key].count += 1;
    return acc;
  }, {});
  const mostVisited = Object.values(nameCounts).sort((a, b) => b.count - a.count)[0];

  const leaderboardUsedCats = Array.from(new Set(
    visited.flatMap((p) =>
      (p.menuItems ?? [])
        .filter((m) => m.rating !== undefined)
        .map((m) => m.category ?? p.category),
    ),
  ));

  // Dish leaderboard — filter at item level using each item's own category tag
  const dishLeaderboard = visited
    .flatMap((p) =>
      (p.menuItems ?? [])
        .filter((m) => m.rating !== undefined)
        .map((m) => ({
          dish: m.name,
          rating: m.rating as number,
          placeName: p.name,
          placeId: p.id,
          itemCat: m.category ?? p.category,
        })),
    )
    .filter((item) => leaderboardCat === 'all' || item.itemCat === leaderboardCat)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 10);
  const latest = visited[0];
  const totalPhotos = visited.reduce((s, p) => s + p.photoUrls.length, 0);

  function handleSignOut() {
    if (confirm('This will sign you out. You can rejoin with the same code anytime.')) {
      clearCoupleCode();
      router.push('/setup');
    }
  }

  const milestones = [
    { icon: Flag, label: 'First place', value: first?.name, id: first?.id },
    { icon: Clock, label: 'Most recent', value: latest?.name, id: latest?.id },
    { icon: Repeat, label: 'Most visited', value: mostVisited && `${mostVisited.name}${mostVisited.count > 1 ? ` (${mostVisited.count}x)` : ''}`, id: mostVisited?.id },
    { icon: Trophy, label: 'Top category', value: sortedCats[0] && `${categoryOf(sortedCats[0][0]).label} (${sortedCats[0][1]})` },
    { icon: Camera, label: 'Total photos', value: totalPhotos.toString() },
  ];

  if (loading) return <Loading full />;

  return (
    <div className="page space-y-10">
      <div>
        <h1 className="page-title">Our Story</h1>
        <div className="mt-6 rounded-3xl bg-primary p-6 text-white shadow-float">
          <p className="font-display text-7xl font-bold leading-none tracking-tighter">{visited.length}</p>
          <p className="mt-1 text-lg font-medium">{visited.length === 1 ? 'place' : 'places'} together</p>
          <div className="mt-6 flex gap-10 border-t border-white/25 pt-4">
            <div>
              <p className="font-display text-2xl font-semibold">{avgRating}</p>
              <p className="text-sm">Average rating</p>
            </div>
            <div>
              <p className="font-display text-2xl font-semibold">{wishlist.length}</p>
              <p className="text-sm">On the wishlist</p>
            </div>
          </div>
        </div>
      </div>

      {/* Dish leaderboard */}
      {leaderboardUsedCats.length > 0 && (
        <section>
          <h2 className="section-title mb-3">Dish Leaderboard</h2>
          {leaderboardUsedCats.length > 1 && (
            <div className="mb-3">
              <ChipRow>
                <Chip active={leaderboardCat === 'all'} onClick={() => setLeaderboardCat('all')}>All</Chip>
                {leaderboardUsedCats.map((cat) => (
                  <CategoryChip key={cat} category={cat} active={leaderboardCat === cat} onClick={() => setLeaderboardCat(cat)} />
                ))}
              </ChipRow>
            </div>
          )}
          <div className="panel divide-y divide-line overflow-hidden">
            {dishLeaderboard.length === 0 && (
              <p className="px-5 py-4 text-sm text-brown-mid">No rated dishes in this category yet</p>
            )}
            {dishLeaderboard.map((entry, i) => (
              <Link
                key={`${entry.placeId}-${entry.dish}-${i}`}
                href={`/place/${entry.placeId}`}
                className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-rose-50/60"
              >
                <span
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                    ['bg-amber-400 text-brown-dark', 'bg-[#DDD6D0] text-brown-dark', 'bg-[#D9A07F] text-brown-dark'][i] ?? 'text-brown-light'
                  }`}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-brown-dark">{entry.dish}</p>
                  <p className="truncate text-sm text-brown-light">{entry.placeName}</p>
                </div>
                <span className="flex-shrink-0 font-display text-xl font-semibold tabular-nums text-brown-dark">{entry.rating}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Favorites */}
      <section>
        <h2 className="section-title mb-3">Favorites</h2>
        <div className="panel divide-y divide-line overflow-hidden">
          {favorites.length === 0 ? (
            <p className="flex items-center gap-2 px-5 py-4 text-sm text-brown-mid">
              Tap the <Star size={16} className="text-primary" aria-label="star" /> on an entry to add it here
            </p>
          ) : (
            favorites.map((p) => (
              <Link key={p.id} href={`/place/${p.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-rose-50/60">
                <CategoryTile category={p.category} size={40} />
                <span className="min-w-0 flex-1 truncate font-semibold text-brown-dark">{p.name}</span>
                <StarRating value={p.rating} readonly size="sm" />
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Category breakdown */}
      {sortedCats.length > 0 && (
        <section>
          <h2 className="section-title mb-3">By Category</h2>
          <div className="panel space-y-4 p-5">
            {sortedCats.map(([cat, count]) => {
              const { label, color, icon: Icon } = categoryOf(cat);
              return (
                <div key={cat} className="flex items-center gap-3">
                  <Icon size={18} strokeWidth={1.75} color={color} className="flex-shrink-0" aria-hidden />
                  <span className="w-20 text-sm font-medium text-brown-dark">{label}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-rose-50">
                    <div className="h-full rounded-full" style={{ width: `${(count / visited.length) * 100}%`, backgroundColor: color }} />
                  </div>
                  <span className="w-5 text-right text-sm font-semibold tabular-nums text-brown-dark">{count}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Milestones */}
      <section>
        <h2 className="section-title mb-3">Milestones</h2>
        <dl className="panel divide-y divide-line px-5">
          {milestones.map(({ icon: Icon, label, value, id }) => (
            <div key={label} className="flex items-center gap-3 py-4 text-[15px]">
              <Icon size={18} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden />
              <dt className="flex-shrink-0 text-brown-mid">{label}</dt>
              <dd className="min-w-0 flex-1 truncate text-right font-semibold text-brown-dark">
                {id ? <Link href={`/place/${id}`} className="hover:text-primary">{value}</Link> : value || '–'}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="text-center">
        <p className="mb-3 text-sm text-brown-mid">
          Couple code <span className="font-semibold tracking-wider text-brown-dark">{coupleCode}</span>
        </p>
        <button onClick={handleSignOut} className="btn-quiet w-full">Change Couple Code</button>
      </div>
    </div>
  );
}
