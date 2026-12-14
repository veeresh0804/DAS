'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Sidebar from '@/components/layout/Sidebar';
import MobileNav from '@/components/layout/MobileNav';
import CustomCursor from '@/components/ui/CustomCursor';
import PageTransition from '@/components/ui/PageTransition';

const NO_LAYOUT_ROUTES = ['/', '/login', '/signup'];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const showLayout = useMemo(() => !NO_LAYOUT_ROUTES.includes(pathname), [pathname]);

  if (!showLayout) {
    return <main>{children}</main>;
  }

  return (
    <>
      <CustomCursor />
      <Navbar />
      <div style={{ display: 'flex', minHeight: '100vh', paddingTop: 64 }}>
        <Sidebar />
        <main
          className="app-main"
          style={{ flex: 1, marginLeft: 240, padding: 'var(--space-4)', maxWidth: 1240, minWidth: 0 }}
        >
          {pathname === '/digest' && <p role="status" style={{padding:'var(--space-3)',color:'var(--color-text-secondary)',background:'var(--color-surface-muted)'}}>Demo reports — these sample summaries do not reflect your personal progress.</p>}
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <MobileNav />
    </>
  );
}
