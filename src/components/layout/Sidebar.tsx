'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { getXp, getLevel, getLevelTitle } from '@/lib/storage';
import { getCurrentDay } from '@/lib/utils/analytics';

interface NavItem { href: string; label: string; icon: string; color: string }
interface Section { label: string; items: NavItem[] }

const sections: Section[] = [
  {
    label: 'Dashboard',
    items: [{ href: '/dashboard', label: 'Home', icon: 'home', color: 'red' }],
  },
  {
    label: 'Learning',
    items: [
      { href: '/practice', label: 'Daily Practice', icon: 'target', color: 'green' },
      { href: '/notebook', label: 'Mistake Notebook', icon: 'books', color: 'yellow' },
      { href: '/my-topics', label: 'My Topics', icon: 'checklist', color: 'green' },
      { href: '/curriculum/sorted', label: 'Problems', icon: 'sort', color: 'blue' },
      { href: '/curriculum/topics', label: 'Topics', icon: 'code', color: 'purple' },
    ],
  },
  {
    label: 'Java OS',
    items: [
      { href: '/java-roadmap', label: 'Java Roadmap', icon: 'roadmap', color: 'green' },
      { href: '/readiness', label: 'Readiness', icon: 'target', color: 'red' },
      { href: '/revision', label: 'Revisions', icon: 'refresh', color: 'yellow' },
      { href: '/interview', label: 'Interview Qs', icon: 'clipboard', color: 'blue' },
      { href: '/study-sessions', label: 'Study Log', icon: 'calendar', color: 'purple' },
      { href: '/plan', label: 'AI Planner', icon: 'brain', color: 'green' },
      { href: '/war-room', label: 'War Room', icon: 'target', color: 'red' },
      { href: '/concept-sandbox', label: 'Sandbox', icon: 'code', color: 'purple' },
      { href: '/companies', label: 'Companies', icon: 'books', color: 'yellow' },
    ],
  },
  {
    label: 'Problems',
    items: [{ href: '/problems', label: 'All Problems', icon: 'code', color: 'purple' }],
  },
  {
    label: 'Preparation',
    items: [
      { href: '/preparation', label: 'SQL & More', icon: 'books', color: 'yellow' },
    ],
  },
  {
    label: 'Analytics',
    items: [
      { href: '/dashboard/heatmap', label: 'Progress', icon: 'heatmap', color: 'blue' },
      { href: '/dashboard/weak', label: 'Weak Topics', icon: 'alert', color: 'yellow' },
      { href: '/digest', label: 'Reports', icon: 'report', color: 'purple' },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/profile', label: 'Profile', icon: 'user', color: 'purple' },
      { href: '/settings', label: 'Settings', icon: 'settings', color: 'yellow' },
      { href: '/logout', label: 'Sign Out', icon: 'logout', color: 'red' },
    ],
  },
];

function Icon({ name }: { name: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'home' && <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>}
      {name === 'calendar' && <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>}
      {name === 'clipboard' && <><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></>}
      {name === 'code' && <><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></>}
      {name === 'books' && <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 7h6"/><path d="M9 11h6"/></>}
      {name === 'bookmark' && <><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></>}
      {name === 'heatmap' && <><path d="M4 22h16"/><path d="M4 2v20"/><rect x="8" y="5" width="3" height="3" rx="1"/><rect x="12" y="5" width="3" height="3" rx="1"/><rect x="16" y="5" width="3" height="3" rx="1"/><rect x="8" y="10" width="3" height="3" rx="1"/><rect x="12" y="10" width="3" height="3" rx="1"/><rect x="16" y="10" width="3" height="3" rx="1"/></>}
      {name === 'alert' && <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>}
      {name === 'report' && <><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 14l2-2 2 2 2-2"/></>}
      {name === 'users' && <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>}
      {name === 'chart' && <><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></>}
      {name === 'user' && <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>}
      {name === 'settings' && <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>}
      {name === 'checklist' && <><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></>}
      {name === 'sort' && <><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></>}
      {name === 'logout' && <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>}
      {name === 'roadmap' && <><circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 6H15a3 3 0 0 1 3 3v6"/></>}
      {name === 'target' && <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/></>}
      {name === 'refresh' && <><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></>}
      {name === 'brain' && <><path d="M9.5 2A2.5 2.5 0 0 0 7 4.5v.55A3.5 3.5 0 0 0 4.5 8.4a3.5 3.5 0 0 0-1 5.6A3.5 3.5 0 0 0 6 20a3.5 3.5 0 0 0 3.5 2H11V2z"/><path d="M14.5 2A2.5 2.5 0 0 1 17 4.5v.55a3.5 3.5 0 0 1 2.5 3.35 3.5 3.5 0 0 1 1 5.6A3.5 3.5 0 0 1 18 20a3.5 3.5 0 0 1-3.5 2H13V2z"/></>}
    </svg>
  );
}

export default function Sidebar() {
  const { user, profile } = useAuth();
  const pathname = usePathname();
  const [solvedCount, setSolvedCount] = useState(0);
  const [currentDay, setCurrentDay] = useState(1);
  const [streak, setStreak] = useState(0);
  const [xp, setXp] = useState(0);
  const level = getLevel(xp);
  const levelTitle = getLevelTitle(level.level);

  useEffect(() => {
    setCurrentDay(getCurrentDay(profile?.startDate));
  }, [profile?.startDate]);

  useEffect(() => {
    (async () => {
      if (!user?.id) return;
      const { getProgress } = await import('@/lib/storage');
      const progress = await getProgress(user.id);
      const solved = progress.filter((p) => p.status === 'solved');
      setSolvedCount(solved.length);
      const xpVal = await getXp(user.id);
      setXp(xpVal);
    })();
  }, [user?.id]);

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';

    return pathname.startsWith(href);
  };

  if (!user) return null;

  return (
    <aside
      className="app-sidebar"
      style={{
        width: 240,
        flexShrink: 0,
        height: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 40,
        background: 'var(--color-surface-panel)',
        borderRight: '3px solid var(--color-border-dark)',
        padding: '0 0 var(--space-4)',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Logo */}
      <div style={{ height: 72, display: 'flex', alignItems: 'center', padding: '0 var(--space-3)', flexShrink: 0, borderBottom: '3px solid var(--color-border-dark)' }}>
        <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <div
            className="animate-float"
            style={{
              width: 42, height: 42,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-accent-primary)',
              border: '3px solid var(--color-border-dark)',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 'var(--font-size-xl)', fontWeight: 700,
              color: '#fff', fontFamily: 'var(--font-family-display)',
            }}
          >
            D
          </div>
          <span style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-primary)' }}>DAS</span>
        </Link>
      </div>

      {/* Mini stat card */}
      <div
        style={{
          margin: 'var(--space-3)',
          padding: 'var(--space-3)',
          borderRadius: 'var(--radius-md)',
          background: 'var(--color-hero-gradient)',
          border: '3px solid var(--color-border-dark)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
          <span
            style={{
              width: 28, height: 28, borderRadius: '50%',
              background: 'var(--color-accent-purple)',
              border: '2px solid var(--color-border-dark)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 12, fontWeight: 700, flexShrink: 0,
            }}
          >
            {level.level}
          </span>
          <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-xp)', flex: 1 }}>{levelTitle}</span>
          <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-primary)' }}>{currentDay}/45</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
          <span className="comic-badge comic-badge--xp">⚡ {xp.toLocaleString()} XP</span>
          <span className="comic-badge comic-badge--solved">✅ {solvedCount}</span>
        </div>
        <div className="comic-progress" style={{ height: 8 }}>
          <div className="comic-progress__fill" style={{ width: `${level.progress}%` }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, fontWeight: 700, color: 'var(--color-text-tertiary)', marginTop: 2 }}>
          <span>Lv.{level.level}</span>
          <span>{level.currentXp.toLocaleString()} / {level.nextXp.toLocaleString()} XP</span>
        </div>
      </div>

      {/* Nav sections */}
      <nav style={{ flex: 1, padding: '0 var(--space-2)' }}>
        {sections.map((section) => (
          <div key={section.label} style={{ marginBottom: 'var(--space-3)' }}>
            <p style={{ margin: '0 var(--space-2) var(--space-1)', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>{section.label}</p>
            {section.items.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 'var(--space-2)',
                    padding: '7px var(--space-2)',
                    marginBottom: 6,
                    borderRadius: 'var(--radius-md)',
                    fontSize: 'var(--font-size-sm)', fontWeight: 700,
                    color: active ? '#fff' : 'var(--color-text-primary)',
                    background: active ? 'var(--color-accent-primary)' : 'transparent',
                    border: active ? '3px solid var(--color-border-dark)' : '3px solid transparent',
                    boxShadow: active ? 'var(--shadow-sm)' : 'none',
                    transform: active ? 'scale(1.02)' : 'none',
                    transition: 'all var(--motion-instant) var(--ease-out)',
                  }}
                  onMouseEnter={(e) => {
                    if (active) return;
                    e.currentTarget.style.background = 'var(--color-accent-yellow)';
                    e.currentTarget.style.border = '3px solid var(--color-border-dark)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                    e.currentTarget.style.transform = 'translate(-2px, -2px)';
                  }}
                  onMouseLeave={(e) => {
                    if (active) return;
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.border = '3px solid transparent';
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'none';
                  }}
                >
                  <span
                    className={`icon-chip icon-chip--${item.color}`}
                    style={{ width: 30, height: 30, color: 'var(--color-text-primary)' }}
                  >
                    <Icon name={item.icon} />
                  </span>
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
