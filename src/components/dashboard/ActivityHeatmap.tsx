'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { getSolvedDates, getStreakData } from '@/lib/storage';
import ScrollReveal from '@/components/ui/ScrollReveal';

const heatColors = [
  'var(--color-surface-muted)',
  'rgba(102,212,110,0.35)',
  'rgba(102,212,110,0.6)',
  'rgba(102,212,110,0.85)',
  'var(--color-accent-green)',
];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function buildYearGrid(solved: Record<string, number>): number[] {
  const grid: number[] = [];
  const now = new Date();
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const dayOfWeek = yearStart.getDay();
  for (let i = 0; i < dayOfWeek; i++) grid.push(0);
  for (let d = 0; d < 365; d++) {
    const date = new Date(yearStart);
    date.setDate(date.getDate() + d);
    const key = date.toISOString().slice(0, 10);
    const count = solved[key] ?? 0;
    if (count === 0) grid.push(0);
    else if (count <= 3) grid.push(1);
    else if (count <= 6) grid.push(2);
    else if (count <= 9) grid.push(3);
    else grid.push(4);
  }
  return grid;
}

export default function ActivityHeatmap() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [data, setData] = useState<number[]>([]);
  const [totalContributions, setTotalContributions] = useState(0);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; date: string; count: number } | null>(null);
  const [streak, setStreak] = useState({ current: 0, longest: 0 });
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const [visibleCells, setVisibleCells] = useState<Set<number>>(new Set());

  useEffect(() => {
    (async () => {
      const solvedDates = await getSolvedDates(userId);
      const total = Object.values(solvedDates).reduce((a, b) => a + b, 0);
      setTotalContributions(total);
      setData(buildYearGrid(solvedDates));
      setStreak(getStreakData(solvedDates));
    })();
  }, [userId]);

  useEffect(() => {
    if (data.length === 0) return;
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-cell-index'));
            if (!isNaN(idx)) {
              setVisibleCells((prev) => new Set(prev).add(idx));
            }
            observerRef.current?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1 }
    );
    cellRefs.current.forEach((ref) => {
      if (ref) observerRef.current?.observe(ref);
    });
    return () => observerRef.current?.disconnect();
  }, [data]);

  const weeks: number[][] = [];
  for (let i = 0; i < data.length; i += 7) {
    weeks.push(data.slice(i, i + 7));
  }

  // identify perfect weeks (all 7 days have contributions)
  const perfectWeeks = new Set<number>();
  for (let w = 0; w < weeks.length; w++) {
    if (weeks[w].length === 7 && weeks[w].every((level) => level > 0)) {
      perfectWeeks.add(w);
    }
  }

  // index of today's cell within the grid (for glow ring)
  const yearStart = new Date(new Date().getFullYear(), 0, 1);
  const startOffset = yearStart.getDay();
  const msPerDay = 1000 * 60 * 60 * 24;
  const todayIdx = startOffset + Math.floor((Date.now() - yearStart.getTime()) / msPerDay);

  return (
    <ScrollReveal>
      <div className="comic-card" style={{ padding: 'var(--space-5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
          <span className="icon-chip icon-chip--green" style={{ width: 40, height: 40, fontSize: 20 }} aria-hidden>📅</span>
          <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
            {totalContributions.toLocaleString()} contributions in the last year
          </h3>
        </div>

        <div style={{ display: 'flex', gap: 3, overflow: 'hidden' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingTop: 16, marginRight: 4 }}>
            {dayLabels.map((d, i) => (
              <span key={i} style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', height: 13, lineHeight: '13px', width: 24, textAlign: 'right', paddingRight: 4, fontFamily: 'var(--font-family-primary)' }}>{d}</span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 3 }}>
            {weeks.map((week, weekIdx) => (
              <div key={weekIdx} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {week.map((level, dayIdx) => {
                  const cellIdx = weekIdx * 7 + dayIdx;
                  const isVisible = visibleCells.has(cellIdx);
                  const isToday = cellIdx === todayIdx;
                  return (
                    <div
                      key={`${weekIdx}-${dayIdx}`}
                      ref={(el) => { cellRefs.current[cellIdx] = el; }}
                      data-cell-index={cellIdx}
                      className={isToday ? 'animate-glow' : undefined}
                      title={`Level ${level}`}
                      style={{
                        width: 13,
                        height: 13,
                        borderRadius: 4,
                        background: heatColors[level],
                        cursor: 'pointer',
                        opacity: isVisible ? 1 : 0,
                        transform: isVisible ? 'scale(1)' : 'scale(0.5)',
                        transition: `opacity 0.3s var(--ease-out), transform 0.15s var(--ease-out)`,
                        transitionDelay: isVisible ? `${cellIdx * 2}ms` : '0ms',
                        border: isToday
                          ? '2px solid var(--color-accent-primary)'
                          : level > 0 ? '1.5px solid var(--color-border-dark)' : '1px solid var(--color-border-default)',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.45)';
                        e.currentTarget.style.zIndex = '2';
                        const date = new Date(new Date().getFullYear(), 0, 1);
                        date.setDate(date.getDate() + cellIdx - (new Date(new Date().getFullYear(), 0, 1).getDay()));
                        const dateStr = date.toISOString().slice(0, 10);
                        const rect = e.currentTarget.getBoundingClientRect();
                        setTooltip({ x: rect.left + rect.width / 2, y: rect.bottom + 8, date: dateStr, count: level });
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.zIndex = '';
                        setTooltip(null);
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-4)', paddingLeft: 28, alignItems: 'center' }}>
          {months.map((m, mi) => (
            <span key={m} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-primary)' }}>
              {m}
              {perfectWeeks.has(mi * 4) && <span style={{ fontSize: 10 }}>⭐</span>}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', justifyContent: 'flex-end', marginTop: 'var(--space-4)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-primary)' }}>
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <div key={l} style={{ width: 13, height: 13, borderRadius: 4, background: heatColors[l], border: l > 0 ? '1.5px solid var(--color-border-dark)' : '1px solid var(--color-border-default)' }} />
          ))}
          <span>More</span>
        </div>

        {tooltip && (
          <div
            role="tooltip"
            className="comic-tooltip"
            style={{
              position: 'fixed',
              left: tooltip.x,
              top: tooltip.y,
              transform: 'translateX(-50%)',
              zIndex: 100,
              pointerEvents: 'none',
            }}
          >
            {tooltip.date} — {tooltip.count} contributions
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-5)' }}>
          <span className="comic-badge comic-badge--solved">Total Solved: {totalContributions.toLocaleString()}</span>
          <span className="comic-badge comic-badge--streak">🔥 Longest Streak: {streak.longest}d</span>
          <span className="comic-badge comic-badge--streak">Current Streak: {streak.current}d</span>
          <span className="comic-badge comic-badge--review">Last Solved: {totalContributions > 0 ? new Date().toISOString().slice(0, 10) : 'Never'}</span>
        </div>
      </div>
    </ScrollReveal>
  );
}
