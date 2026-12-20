'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCoupleCode } from '../../hooks/useCoupleCode';
import Nav from '../../components/Nav';
import { Loading } from '../../components/ui';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { coupleCode, loading } = useCoupleCode();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !coupleCode) router.replace('/setup');
  }, [coupleCode, loading, router]);

  if (loading || !coupleCode) {
    return (
      <Loading full />
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1 pb-28 md:pb-0 md:pl-56">{children}</main>
      <Nav />
    </div>
  );
}
