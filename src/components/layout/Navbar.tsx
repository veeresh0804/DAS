'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { getXp, getSolvedDates, getStreakData } from '@/lib/storage';
import { LevelBadge } from '@/components/ui/LevelBadge';

export default function Navbar() {
  const { user, profile } = useAuth();
  const [showProfile, setShowProfile] = useState(false);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    (async () => {
      if (!user?.id) return;
      const xpVal = await getXp(user.id);
      setXp(xpVal);
      const solvedDates = await getSolvedDates(user.id);
      const streakData = getStreakData(solvedDates);
      setStreak(streakData.current);
    })();
  }, [user?.id]);

  const initials = profile?.name
    ? profile.name.split(' ').map((s: string) => s[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  if (!user) return null;

  return (
    <header
      className="app-navbar"
      style={{
        position: 'fixed',
        top: 0,
        left: 240,
        right: 0,
        zIndex: 30,
        height: 64,
        background: 'var(--color-surface-panel)',
        borderBottom: '3px solid var(--color-border-dark)',
      }}
    >
      <div
        style={{
          height: '100%',
          padding: '0 var(--space-4)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginLeft: 'auto' }}>
          <LevelBadge xp={xp} />
          <span
            className="comic-badge comic-badge--xp"
            style={{ padding: '6px 12px', fontSize: 'var(--font-size-sm)' }}
            title="Experience points"
          >
            ⚡ {xp.toLocaleString()} XP
          </span>
          <Link
            href="/dashboard/heatmap"
            aria-label="View streak"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              padding: '7px 14px',
              borderRadius: 'var(--radius-pill)',
              background: '#FFE0C2',
              border: '3px solid var(--color-border-dark)',
              boxShadow: 'var(--shadow-sm)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 700,
              color: '#7a3a00',
              textDecoration: 'none',
              transition: 'all var(--motion-instant) var(--ease-out)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translate(-2px, -2px)';
              e.currentTarget.style.boxShadow = 'var(--shadow-1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
            }}
          >
            <span role="img" aria-label="flame">&#x1F525;</span>
            {streak}d Streak
          </Link>

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowProfile(!showProfile)}
              aria-label={profile?.name || 'User menu'}
              aria-expanded={showProfile}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: '3px solid var(--color-border-dark)',
                background: 'var(--color-accent-purple)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                color: '#fff',
                cursor: 'pointer',
                padding: 0,
                boxShadow: 'var(--shadow-sm)',
                transition: 'all var(--motion-instant) var(--ease-out)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translate(-1px, -1px)';
                e.currentTarget.style.boxShadow = 'var(--shadow-1)';
              }}
              onMouseLeave={(e) => {
                if (!showProfile) {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                }
              }}
            >
              {initials}
            </button>

            {showProfile && (
              <div
                role="menu"
                style={{
                  position: 'absolute',
                  top: 42,
                  right: 0,
                  width: 180,
                  padding: 'var(--space-2)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-surface-white)',
                  border: '2px solid var(--color-border-dark)',
                  boxShadow: 'var(--shadow-2)',
                  zIndex: 50,
                }}
                onMouseLeave={() => setShowProfile(false)}
              >
                <div style={{ padding: 'var(--space-3) var(--space-3)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-primary)', fontWeight: 700, borderBottom: '2px solid var(--color-border-dark)', marginBottom: 'var(--space-1)' }}>
                  {profile?.name || 'User'}
                </div>
                <Link
                  href="/profile"
                  role="menuitem"
                  style={{ display: 'block', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-xs)', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)', textDecoration: 'none', transition: 'background var(--motion-instant)' }}
                  onClick={() => setShowProfile(false)}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#f0f0f0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  Profile
                </Link>
                <Link
                  href="/settings"
                  role="menuitem"
                  style={{ display: 'block', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-xs)', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)', textDecoration: 'none', transition: 'background var(--motion-instant)' }}
                  onClick={() => setShowProfile(false)}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#f0f0f0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  Settings
                </Link>
                <div style={{ height: 1, background: '#000', margin: 'var(--space-1) 0' }} />
                <Link
                  href="/logout"
                  role="menuitem"
                  style={{ display: 'block', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-xs)', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-danger)', textDecoration: 'none', transition: 'background var(--motion-instant)' }}
                  onClick={() => setShowProfile(false)}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#f0f0f0'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  Sign Out
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
