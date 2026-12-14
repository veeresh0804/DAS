'use client';

import { useEffect, useRef, useState } from 'react';
import { WeeklyDigestData } from '@/lib/types';
import ScrollReveal from '@/components/ui/ScrollReveal';

function DonutChart({ percentage }: { percentage: number }) {
  const [offset, setOffset] = useState(251.2);
  const ref = useRef<SVGCircleElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          setTimeout(() => {
            setOffset(251.2 - (251.2 * percentage) / 100);
          }, 100);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [percentage]);

  const circumference = 251.2;

  return (
    <div style={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
      <svg width="80" height="80" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="var(--color-surface-muted)"
          strokeWidth="8"
        />
        <circle
          ref={ref}
          cx="50"
          cy="50"
          r="40"
          fill="none"
          stroke="var(--color-surface-raised)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 50 50)"
          style={{
            transition: 'stroke-dashoffset 0.4s var(--ease-out)',
          }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: 'var(--font-size-lg)',
          fontWeight: 700,
          color: 'var(--color-text-secondary)',
          fontFamily: 'var(--font-family-display)',
        }}
      >
        {percentage}%
      </div>
    </div>
  );
}

export default function DigestCard({ digest }: { digest: WeeklyDigestData }) {
  const targetMet = digest.problemsSolved >= digest.targetCount;
  const progressPct = Math.min(Math.round((digest.problemsSolved / digest.targetCount) * 100), 100);

  return (
    <ScrollReveal>
      <div
        className="comic-card"
        style={{
          padding: 'var(--space-7)',
          background: 'var(--color-surface-panel)',
          border: '2px solid var(--color-border-dark)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-1)',
          maxWidth: 600,
          transition: 'transform var(--motion-fast) var(--ease-out), box-shadow var(--motion-fast) var(--ease-out)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'translate(-2px, -2px)';
          e.currentTarget.style.boxShadow = 'var(--shadow-2)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'translate(0, 0)';
          e.currentTarget.style.boxShadow = 'var(--shadow-1)';
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-7)' }}>
          <div>
            <h2 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>
              Weekly Digest
            </h2>
            <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0', fontFamily: 'var(--font-family-primary)' }}>
              {digest.weekStart} — {digest.weekEnd}
            </p>
          </div>
          <DonutChart percentage={progressPct} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
          <Metric label="Problems Solved" value={digest.problemsSolved.toString()} sub={`Target: ${digest.targetCount}`} color={targetMet ? 'var(--color-success)' : 'var(--color-warning)'} />
          <Metric label="Verified" value={digest.verifiedSolved.toString()} sub={`Manual: ${digest.manualSolved}`} color="var(--color-success)" />
          <Metric label="Current Streak" value={`${digest.currentStreak}d`} sub={`Days active: ${digest.daysActive}`} color="var(--color-success)" />
          <Metric label="Weakest Topic" value={digest.weakestTopic} sub={`${digest.weakestTopicPercentage}% mastery`} color="var(--color-danger)" bold />
        </div>
      </div>
    </ScrollReveal>
  );
}

function Metric({ label, value, sub, color, bold }: { label: string; value: string; sub: string; color: string; bold?: boolean }) {
  return (
    <div style={{
      padding: 'var(--space-5)',
      borderRadius: 'var(--radius-sm)',
      background: 'var(--color-surface-muted)',
      border: '2px solid var(--color-border-dark)',
      boxShadow: 'var(--shadow-1)',
    }}>
      <p style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-family-primary)' }}>
        {label}
      </p>
      <p style={{
        margin: 0,
        fontSize: 'var(--font-size-xl)',
        fontWeight: bold ? 700 : 600,
        color,
        fontFamily: 'var(--font-family-display)',
      }}>
        {value}
      </p>
      <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-family-primary)' }}>{sub}</p>
    </div>
  );
}
