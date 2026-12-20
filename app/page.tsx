'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCoupleCode } from '../hooks/useCoupleCode';
import { Loading } from '../components/ui';

export default function Home() {
  const { coupleCode, loading } = useCoupleCode();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(coupleCode ? '/map' : '/setup');
  }, [coupleCode, loading, router]);

  return <Loading full />;
}
