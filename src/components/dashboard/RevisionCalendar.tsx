'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { getSolvedDates } from '@/lib/storage';
import ScrollReveal from '@/components/ui/ScrollReveal';

const levels: Record<number, string> = {
  0: 'var(--color-surface-muted)',
  1: 'rgba(102,212,110,0.35)',
  2: 'rgba(102,212,110,0.6)',
  3: 'rgba(102,212,110,0.85)',
  4: 'var(--color-accent-green)',
};

export default function RevisionCalendar({ month }: { month: string }) {
  const { user } = useAuth();
  const [grid, setGrid] = useState<number[]>([]);

  useEffect(() => {
    (async () => {
      if (!user?.id) return;
      const solvedDates = await getSolvedDates(user.id);
      const now = new Date();
      const year = now.getFullYear();
      const monthIdx = now.getMonth();
      const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
      const cells: number[] = [];
      for (let d = 1; d <= daysInMonth; d++) {
        const key = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const count = solvedDates[key] ?? 0;
        cells.push(count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 6 ? 3 : 4);
      }
      setGrid(cells);
    })();
  }, [user?.id]);

  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <span className="icon-chip icon-chip--blue" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>🔁</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            Revision Calendar — {month}
          </h3>
        </div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {grid.map((level, i) => (
            <div
              key={i}
              title={`Day ${i + 1}: ${level} contributions`}
              style={{
                width: 16,
                height: 16,
                borderRadius: 5,
                background: levels[level] || levels[0],
                border: level > 0 ? '2px solid var(--color-border-dark)' : '1.5px solid var(--color-border-default)',
              }}
            />
          ))}
        </div>
      </div>
    </ScrollReveal>
  );
}
