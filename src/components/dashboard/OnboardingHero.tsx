'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { APP_CONFIG } from '@/lib/config';

export default function OnboardingHero() {
  const { refreshProfile } = useAuth();
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  const handleStart = async () => {
    setStarting(true);
    try {
      const res = await fetch('/api/course/start', { method: 'POST' });
      if (res.ok) {
        await refreshProfile();
        router.replace('/dashboard');
      }
    } catch {
      setStarting(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '70vh',
        textAlign: 'center',
        padding: 'var(--space-7)',
      }}
    >
      <div
        className="comic-card"
        style={{
          maxWidth: 560,
          width: '100%',
          padding: 'var(--space-7)',
          background: 'var(--color-hero-gradient)',
          border: '4px solid var(--color-border-dark)',
          boxShadow: 'var(--shadow-1)',
        }}
      >
        <div style={{ fontSize: 72, marginBottom: 'var(--space-4)' }} aria-hidden="true">🚀</div>
        <h1
          style={{
            fontSize: 'var(--font-size-3xl)',
            fontWeight: 700,
            margin: '0 0 var(--space-2)',
            fontFamily: 'var(--font-family-display)',
            color: 'var(--color-text-primary)',
          }}
        >
          Ready to begin your<br />DSA Journey?
        </h1>
        <p
          style={{
            fontSize: 'var(--font-size-lg)',
            color: 'var(--color-text-primary)',
            margin: '0 0 var(--space-5)',
            opacity: 0.85,
            lineHeight: 1.6,
          }}
        >
          Master Data Structures &amp; Algorithms with {APP_CONFIG.TOTAL_PROBLEMS} curated LeetCode problems, progress tracking, and weekly reports.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-6)',
          }}
        >
          {[
            { icon: '⚔️', label: `${APP_CONFIG.TOTAL_PROBLEMS} Problems`, desc: 'Full LeetCode bank' },
            { icon: '📊', label: 'Track Progress', desc: 'XP, Streaks & Stats' },
            { icon: '🏆', label: 'Daily Practice', desc: 'Build consistency' },
          ].map((item) => (
            <div
              key={item.label}
              className="comic-card"
              style={{
                padding: 'var(--space-3)',
                background: 'var(--color-surface-panel)',
                border: '2px solid var(--color-border-dark)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 'var(--space-1)' }}>{item.icon}</div>
              <div style={{ color: 'var(--color-text-primary)' }}>{item.label}</div>
              <div style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-xs)' }}>{item.desc}</div>
            </div>
          ))}
        </div>

        <button
          onClick={handleStart}
          disabled={starting}
          className="comic-btn comic-btn--primary"
          style={{
            minHeight: 56,
            padding: '0 var(--space-8)',
            fontSize: 'var(--font-size-xl)',
            fontWeight: 700,
            fontFamily: 'var(--font-family-display)',
            cursor: starting ? 'wait' : 'pointer',
            border: '3px solid var(--color-border-dark)',
          }}
        >
          {starting ? '🚀 Starting...' : '⚡ START MY JOURNEY'}
        </button>
      </div>
    </div>
  );
}
