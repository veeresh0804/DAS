'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';

interface Tab { href: string; label: string; icon: string; color: string }

const tabs: Tab[] = [
  { href: '/dashboard', label: 'Home', icon: 'home', color: 'red' },
  { href: '/problems', label: 'Problems', icon: 'code', color: 'purple' },
  { href: '/dashboard/heatmap', label: 'Progress', icon: 'heatmap', color: 'green' },
  { href: '/profile', label: 'Profile', icon: 'user', color: 'yellow' },
];

function Icon({ name }: { name: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'home' && <><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>}
      {name === 'calendar' && <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>}
      {name === 'code' && <><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></>}
      {name === 'heatmap' && <><path d="M4 22h16"/><path d="M4 2v20"/><rect x="8" y="5" width="3" height="3" rx="1"/><rect x="12" y="5" width="3" height="3" rx="1"/><rect x="8" y="10" width="3" height="3" rx="1"/><rect x="12" y="10" width="3" height="3" rx="1"/></>}
      {name === 'user' && <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></>}
    </svg>
  );
}

export default function MobileNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  if (!user) return null;

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === href : pathname.startsWith(href);

  return (
    <nav
      className="app-mobilenav"
      aria-label="Primary"
      style={{
        position: 'fixed',
        bottom: 14,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: 8,
        background: 'var(--color-surface-panel)',
        border: '3px solid var(--color-border-dark)',
        borderRadius: 'var(--radius-pill)',
        boxShadow: 'var(--shadow-1)',
      }}
    >
      {tabs.map((tab) => {
        const active = isActive(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            aria-label={tab.label}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              width: active ? 64 : 52,
              height: active ? 64 : 52,
              marginTop: active ? -18 : 0,
              borderRadius: '50%',
              border: '3px solid var(--color-border-dark)',
              background: active ? 'var(--color-accent-primary)' : 'var(--color-surface-muted)',
              color: active ? '#fff' : 'var(--color-text-primary)',
              boxShadow: active ? 'var(--shadow-sm)' : 'none',
              transition: 'all var(--motion-fast) var(--ease-bounce)',
            }}
          >
            <Icon name={tab.icon} />
            {active && <span style={{ fontSize: 10, fontWeight: 700 }}>{tab.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
