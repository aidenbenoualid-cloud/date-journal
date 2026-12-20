'use client';
import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCoupleCode } from '../../hooks/useCoupleCode';

function randomCode() {
  return Math.random().toString(36).slice(2, 6).toUpperCase() +
         Math.random().toString(36).slice(2, 6).toUpperCase();
}

export default function SetupPage() {
  const { saveCoupleCode } = useCoupleCode();
  const router = useRouter();

  const [newCode, setNewCode] = useState('');
  const [joinCode, setJoinCode] = useState('');

  // Picked in the browser so every visitor gets their own code
  useEffect(() => setNewCode(randomCode()), []);

  function enter(code: string) {
    saveCoupleCode(code.trim().toUpperCase());
    router.push('/map');
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream p-6">
      <div className="w-full max-w-sm">
        <Heart size={36} className="fill-primary text-primary" aria-hidden />
        <h1 className="mt-5 font-display text-5xl font-bold leading-[0.95] tracking-tight text-brown-dark">
          Our Food<br />Journal
        </h1>
        <p className="mt-3 text-brown-mid">Every bite together, in one place.</p>

        <div className="panel mt-8 p-6">
          <h2 className="section-title">Start a new journal</h2>
          <p className="mt-1 text-sm text-brown-mid">Share this code with your partner.</p>
          <p className="my-5 min-h-[4.25rem] rounded-2xl bg-rose-100/70 py-4 text-center font-display text-3xl font-bold tracking-[0.15em] text-primary">
            {newCode}
          </p>
          <button onClick={() => enter(newCode)} disabled={!newCode} className="btn-primary w-full">Create journal</button>
        </div>

        <form
          className="panel mt-4 p-6"
          onSubmit={(e) => { e.preventDefault(); if (joinCode.trim().length >= 4) enter(joinCode); }}
        >
          <h2 className="section-title">Join your partner</h2>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Couple code"
            aria-label="Couple code"
            maxLength={20}
            autoCapitalize="characters"
            autoCorrect="off"
            className="field my-4 text-center text-lg font-semibold tracking-widest"
          />
          <button type="submit" disabled={joinCode.trim().length < 4} className="btn-quiet w-full">Join journal</button>
        </form>
      </div>
    </div>
  );
}
