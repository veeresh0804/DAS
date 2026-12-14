'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import {
  fetchJavaTopicProgress,
  fetchPracticeAttempts,
  fetchRevisions,
  fetchInterviewProgress,
  fetchStudySessions,
} from '@/lib/db/java';
import type {
  JavaTopicProgressRecord,
  PracticeAttemptRecord,
  RevisionRecord,
  InterviewProgressRecord,
  StudySessionRecord,
} from '@/lib/db/java';
import {
  computeReadiness,
  detectWeakAreas,
  generateStudyPlan,
  pctBar,
} from '@/lib/analytics/javaOS';
import { getJavaTopic } from '@/lib/curriculum/javaRoadmap';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

const BLOCK_ICON: Record<string, string> = {
  revision: '🔁',
  weakness: '🎯',
  learning: '📖',
  dsa: '🧩',
  interview: '🎤',
};

function barColor(pct: number): string {
  return pct >= 75 ? 'var(--color-success)' : pct >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';
}

export default function WarRoomPage() {
  const { user } = useAuth();
  const [data, setData] = useState<{
    progress: Record<string, JavaTopicProgressRecord>;
    attempts: PracticeAttemptRecord[];
    revisions: RevisionRecord[];
    interviewProgress: Record<string, InterviewProgressRecord>;
    sessions: StudySessionRecord[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    Promise.all([
      fetchJavaTopicProgress(user.id),
      fetchPracticeAttempts(user.id),
      fetchRevisions(user.id),
      fetchInterviewProgress(user.id),
      fetchStudySessions(user.id, 60),
    ])
      .then(([progress, attempts, revisions, interviewProgress, sessions]) =>
        setData({ progress, attempts, revisions, interviewProgress, sessions })
      )
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to enter the war room.</p>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} height={120} />
        ))}
      </div>
    );
  }

  const readiness = computeReadiness(data);
  const weakAreas = detectWeakAreas(data.attempts, data.progress);
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const dueRevisions = data.revisions
    .filter((r) => !r.completedAt && r.scheduledFor <= todayStr)
    .slice(0, 5);
  const plan = generateStudyPlan({ ...data, capacityHours: 6 });
  const priorities = plan.blocks.slice(0, 3);

  const panelStyle = {
    background: 'var(--color-surface-panel)',
    border: '3px solid var(--color-border-dark)',
    borderRadius: 'var(--radius-md)',
    padding: 'var(--space-3)',
  };

  return (
    <div style={{ paddingBottom: 80, maxWidth: 860, margin: '0 auto' }}>
      {/* Header banner */}
      <ScrollReveal>
        <div
          style={{
            background: 'var(--color-hero-gradient)',
            border: '3px solid var(--color-border-dark)',
            boxShadow: 'var(--shadow-sm)',
            borderRadius: 'var(--radius-lg)',
            padding: 'var(--space-4)',
            textAlign: 'center',
            marginBottom: 'var(--space-4)',
          }}
        >
          <h1 style={{ margin: 0, fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-xl)', color: '#fff', letterSpacing: '0.1em' }}>
            ⚔️ PLACEMENT WAR ROOM
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'rgba(255,255,255,0.9)' }}>
            Final-week command center — everything that moves your offer, nothing else.
          </p>
        </div>
      </ScrollReveal>

      {/* Readiness row */}
      <ScrollReveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          {[{ label: 'TRUE READINESS', pct: readiness.trueReadiness }, ...readiness.components.map((c) => ({ label: c.label.toUpperCase(), pct: c.pct }))].map((item) => (
            <div key={item.label} style={{ ...panelStyle, textAlign: 'center' }}>
              <strong style={{ display: 'block', fontSize: 'var(--font-size-xl)', color: barColor(item.pct), fontFamily: 'var(--font-family-display)' }}>
                {item.pct}%
              </strong>
              <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>{item.label}</span>
            </div>
          ))}
        </div>
      </ScrollReveal>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(380px, 100%), 1fr))', gap: 'var(--space-3)' }}>
        {/* Weak areas */}
        <ScrollReveal>
          <section style={panelStyle}>
            <h2 style={{ margin: '0 0 var(--space-2)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-md)', color: 'var(--color-danger)' }}>
              🔴 Weak areas
            </h2>
            {weakAreas.length === 0 ? (
              <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
                No measured weaknesses yet — log practice attempts to reveal them.
              </p>
            ) : (
              weakAreas.slice(0, 5).map((w) => (
                <div key={w.key} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{w.label}</span>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: w.accuracyPct < 50 ? 'var(--color-danger)' : 'var(--color-warning)' }}>
                    {w.accuracyPct}%
                  </span>
                </div>
              ))
            )}
            <code style={{ display: 'block', marginTop: 8, fontSize: 11, color: 'var(--color-text-muted)' }} aria-hidden="true">
              {pctBar(readiness.components.find((c) => c.key === 'solving')?.pct ?? 0)} problem solving
            </code>
          </section>
        </ScrollReveal>

        {/* Revision due */}
        <ScrollReveal>
          <section style={panelStyle}>
            <h2 style={{ margin: '0 0 var(--space-2)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-md)', color: 'var(--color-accent-yellow)' }}>
              🔁 Revision due
            </h2>
            {dueRevisions.length === 0 ? (
              <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-success)' }}>
                ✅ Nothing overdue — retention is under control.
              </p>
            ) : (
              dueRevisions.map((r) => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{getJavaTopic(r.topicId)?.title ?? r.topicId}</span>
                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: r.scheduledFor < todayStr ? 'var(--color-danger)' : 'var(--color-text-tertiary)' }}>
                    Rev {r.stage}
                  </span>
                </div>
              ))
            )}
          </section>
        </ScrollReveal>
      </div>

      {/* Today's priorities */}
      <ScrollReveal>
        <section
          style={{
            ...panelStyle,
            background: 'var(--tint-yellow)',
            marginTop: 'var(--space-3)',
          }}
        >
          <h2 style={{ margin: '0 0 var(--space-2)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-md)' }}>
            🎯 Today&apos;s priority stack
          </h2>
          {priorities.map((b, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 6 }}>
              <strong style={{ width: 20 }}>{i + 1}.</strong>
              <span>{BLOCK_ICON[b.kind]}</span>
              <span style={{ flex: 1, fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{b.title}</span>
              <span className="comic-badge comic-badge--xp">{b.minutes}m</span>
            </div>
          ))}
          <p style={{ margin: '6px 0 0', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
            Bottleneck: {readiness.bottleneck ? `${readiness.bottleneck.label} — ${readiness.recommendedAction}` : 'none — stay sharp with mocks.'}
          </p>
        </section>
      </ScrollReveal>

      {/* Actions */}
      <ScrollReveal>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', justifyContent: 'center', marginTop: 'var(--space-4)' }}>
          <Link href="/interview/simulate" className="comic-btn comic-btn--primary">🎤 Mock interview now</Link>
          <Link href="/revision" className="comic-btn comic-btn--yellow">🔁 Clear revisions</Link>
          <Link href="/plan" className="comic-btn comic-btn--blue">🤖 Full day plan</Link>
        </div>
      </ScrollReveal>
    </div>
  );
}
