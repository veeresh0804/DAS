'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { getProgress, getSolvedDates } from '@/lib/storage';
import ActivityHeatmap from '@/components/dashboard/ActivityHeatmap';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { Card } from '@/components/ui/Card';
import { CountUp } from '@/components/ui/CountUp';

export default function HeatmapPage() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [loading, setLoading] = useState(true);
  const [totalSolved, setTotalSolved] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [lastSolved, setLastSolved] = useState('');

  useEffect(() => {
    (async () => {
      if (!userId) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const progress = await getProgress(userId);
        const solved = progress.filter((p) => p.status === 'solved');
        setTotalSolved(solved.length);

        const solvedDates = await getSolvedDates(userId);
        const dates = Object.keys(solvedDates).sort();
        if (dates.length > 0) {
          setLastSolved(dates[dates.length - 1]);
        }

        let current = 0;
        let longest = 0;
        const today = new Date().toISOString().slice(0, 10);
        for (let i = dates.length - 1; i >= 0; i--) {
          const expected = new Date(today);
          expected.setDate(expected.getDate() - (dates.length - 1 - i));
          const expectedStr = expected.toISOString().slice(0, 10);
          if (dates[i] === expectedStr) current++;
          else break;
        }
        setCurrentStreak(current);

        let temp = 0;
        for (let i = 0; i < dates.length; i++) {
          if (i === 0 || new Date(dates[i]).getTime() - new Date(dates[i - 1]).getTime() <= 86400000 * 2) {
            temp++;
            longest = Math.max(longest, temp);
          } else {
            temp = 1;
          }
        }
        setLongestStreak(Math.max(longest, current));
      } catch (error) {
        console.error('Failed to load heatmap data:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  const stats: { icon: string; chip: string; label: string; value: number; suffix?: string; text?: string; color: string }[] = [
    { icon: '✅', chip: 'icon-chip--green', label: 'Total Solved', value: totalSolved, color: 'var(--color-accent-green)' },
    { icon: '🏆', chip: 'icon-chip--yellow', label: 'Longest Streak', value: longestStreak, suffix: 'd', color: 'var(--color-accent-yellow)' },
    { icon: '🔥', chip: 'icon-chip--red', label: 'Current Streak', value: currentStreak, suffix: 'd', color: 'var(--color-streak)' },
    { icon: '📅', chip: 'icon-chip--blue', label: 'Last Solved', value: 0, text: lastSolved || 'Not started', color: 'var(--color-accent-blue)' },
  ];

  // Show loading state
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--color-text-tertiary)' }}>
        <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Loading heatmap data...</div>
        <div style={{ marginTop: 'var(--space-3)' }}>Fetching your progress and activity...</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-6)' }} data-reveal>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, fontFamily: 'var(--font-family-display)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="icon-chip icon-chip--purple" style={{ width: 48, height: 48, fontSize: 24 }} aria-hidden="true">📊</span>
          Progress Heatmap
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-2) 0 0' }}>
          Your coding activity and topic-level progress
        </p>
      </div>

      {/* ===== Summary stat cards ===== */}
      <ScrollReveal>
        <div style={{ display: 'grid', gap: 'var(--space-4)', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 'var(--space-6)' }}>
          {stats.map((s) => (
            <Card key={s.label} padding="var(--space-4)" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <span className={`icon-chip ${s.chip}`} style={{ width: 44, height: 44, fontSize: 22 }} aria-hidden="true">{s.icon}</span>
              <div>
                <div style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>{s.label}</div>
                {s.text !== undefined ? (
                  <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, fontFamily: 'var(--font-family-display)', color: 'var(--color-text-primary)', marginTop: 4 }}>{s.text}</div>
                ) : (
                  <CountUp
                    value={s.value}
                    suffix={s.suffix ?? ''}
                    style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, fontFamily: 'var(--font-family-display)', color: s.color, display: 'block', marginTop: 2 }}
                  />
                )}
              </div>
            </Card>
          ))}
        </div>
      </ScrollReveal>

      {/* ===== Activity heatmap ===== */}
      <ScrollReveal>
        <ActivityHeatmap />
      </ScrollReveal>
    </div>
  );
}
