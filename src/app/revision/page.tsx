'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { fetchRevisions, completeRevision, todayStr, diffDaysFromToday } from '@/lib/db/java';
import type { RevisionRecord } from '@/lib/db/java';
import { getJavaTopic } from '@/lib/curriculum/javaRoadmap';
import ScrollReveal from '@/components/ui/ScrollReveal';
import ConfidenceStars from '@/components/javaOS/ConfidenceStars';
import PracticeWorkspace from '@/components/practice/PracticeWorkspace';

const RECALL_STEPS = [
  'Recall the concept without notes',
  'Write a small example from memory',
  'Answer 2–3 interview questions aloud',
  'Solve one small related problem',
  'Explain it as if teaching',
];

export default function RevisionPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [revisions, setRevisions] = useState<RevisionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingTopicId, setRatingTopicId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    fetchRevisions(user.id)
      .then(setRevisions)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const today = todayStr();

  const grouped = useMemo(() => {
    const pending = revisions.filter((r) => !r.completedAt);
    const done = revisions
      .filter((r) => !!r.completedAt)
      .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
      .slice(0, 10);
    const overdue = pending.filter((r) => r.scheduledFor < today);
    const dueToday = pending.filter((r) => r.scheduledFor === today);
    const upcoming = pending.filter((r) => r.scheduledFor > today);
    return { overdue, dueToday, upcoming, done };
  }, [revisions, today]);

  const handleComplete = async (revision: RevisionRecord, performanceConfidence: number) => {
    if (!user?.id || completing) return;
    setCompleting(true);
    try {
      await completeRevision(user.id, revision.id, performanceConfidence);
      const updated = await fetchRevisions(user.id);
      const topicTitle = getJavaTopic(revision.topicId)?.title ?? revision.topicId;
      const nextForTopic = updated.find(
        (r) => r.topicId === revision.topicId && r.stage > revision.stage && !r.completedAt
      );
      if (nextForTopic) {
        const days = diffDaysFromToday(nextForTopic.scheduledFor);
        addToast(
          performanceConfidence <= 2
            ? `Weak recall logged — ${topicTitle} revision pulled to ${days === 0 ? 'today' : nextForTopic.scheduledFor}`
            : performanceConfidence >= 4
              ? `Strong recall! ${topicTitle} pushed further out (${nextForTopic.scheduledFor})`
              : `${topicTitle} revised — next on ${nextForTopic.scheduledFor}`,
          'success'
        );
      } else {
        addToast(`${topicTitle} fully revised 🎉`, 'success');
      }
      setRevisions(updated);
      setRatingTopicId(null);
    } catch {
      addToast('Failed to complete revision', 'error');
    } finally {
      setCompleting(false);
    }
  };

  const topicLabel = (id: string) => getJavaTopic(id)?.title ?? id;

  const renderRow = (rev: RevisionRecord, tone: 'overdue' | 'due' | 'upcoming') => {
    const meta = getJavaTopic(rev.topicId);
    const isRating = ratingTopicId === rev.id;
    const borderTone =
      tone === 'overdue' ? 'var(--color-danger)' : tone === 'due' ? 'var(--color-warning)' : 'var(--color-border-muted)';
    return (
      <div
        key={rev.id}
        style={{
          background: 'var(--color-surface-panel)',
          border: `3px solid var(--color-border-dark)`,
          boxShadow: tone !== 'upcoming' ? 'var(--shadow-sm)' : 'none',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-3)',
          marginBottom: 'var(--space-2)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <span className="comic-badge" style={{ borderColor: borderTone, color: borderTone }}>
            Rev {rev.stage}/5
          </span>
          <strong style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-primary)' }}>
            {meta ? meta.title : topicLabel(rev.topicId)}
          </strong>
          <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
            scheduled {rev.scheduledFor}
            {tone === 'overdue' && ` · ${Math.abs(diffDaysFromToday(rev.scheduledFor))}d overdue`}
            {tone === 'upcoming' && ` · in ${diffDaysFromToday(rev.scheduledFor)}d`}
          </span>

          {!isRating ? (
            <button
              className="comic-btn comic-btn--primary"
              disabled={completing}
              onClick={() => setRatingTopicId(rev.id)}
              style={{ marginLeft: 'auto', minHeight: 38, fontSize: 'var(--font-size-sm)' }}
            >
              Complete revision
            </button>
          ) : (
            <button className="comic-btn comic-btn--ghost" onClick={() => setRatingTopicId(null)} style={{ marginLeft: 'auto', minHeight: 38 }}>
              Cancel
            </button>
          )}
        </div>

        {isRating && (
          <div
            style={{
              marginTop: 'var(--space-3)',
              paddingTop: 'var(--space-3)',
              borderTop: '2px dashed var(--color-border-muted)',
            }}
          >
            <p style={{ margin: '0 0 6px', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
              How well did you recall it? Your score adapts the next interval.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <ConfidenceStars value={0} onChange={(v) => v > 0 && handleComplete(rev, v)} />
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 700 }}>
                ≤2 → tomorrow · 3 → normal · ≥4 → pushed out
              </span>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to view your revisions.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80, maxWidth: 860, margin: '0 auto' }}>
      <ScrollReveal>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
          Spaced Revision
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 var(--space-4)' }}>
          Scheduled at day 1 / 3 / 7 / 14 / 30 after you start a topic — then adapted by your recall performance.
        </p>
      </ScrollReveal>

      <PracticeWorkspace mode="reviews"/>
      {/* Stats */}
      <ScrollReveal>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-5)' }}>
          <span className="comic-badge comic-badge--review">🔁 {revisions.filter((r) => !r.completedAt).length} pending</span>
          <span className="comic-badge" style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}>
            🔴 {grouped.overdue.length} overdue
          </span>
          <span className="comic-badge" style={{ borderColor: 'var(--color-warning)', color: 'var(--color-warning)' }}>
            🟡 {grouped.dueToday.length} due today
          </span>
          <span className="comic-badge comic-badge--solved">✅ {revisions.filter((r) => r.completedAt).length} completed</span>
        </div>
      </ScrollReveal>

      {/* Recall ritual */}
      <ScrollReveal>
        <div
          className="comic-card comic-card--blue"
          style={{ padding: 'var(--space-4)', marginBottom: 'var(--space-5)' }}
        >
          <strong style={{ display: 'block', marginBottom: 8 }}>Active recall ritual (no rereading):</strong>
          <ol style={{ margin: 0, paddingLeft: 20, fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)' }}>
            {RECALL_STEPS.map((s) => (
              <li key={s} style={{ marginBottom: 2 }}>{s}</li>
            ))}
          </ol>
        </div>
      </ScrollReveal>

      {loading ? (
        <p style={{ fontWeight: 700, color: 'var(--color-text-tertiary)' }}>Loading…</p>
      ) : (
        <>
          {grouped.overdue.length > 0 && (
            <ScrollReveal>
              <section style={{ marginBottom: 'var(--space-5)' }}>
                <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-danger)', margin: '0 0 var(--space-3)' }}>
                  🔴 Overdue
                </h2>
                {grouped.overdue.map((r) => renderRow(r, 'overdue'))}
              </section>
            </ScrollReveal>
          )}

          {grouped.dueToday.length > 0 && (
            <ScrollReveal>
              <section style={{ marginBottom: 'var(--space-5)' }}>
                <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-accent-yellow)', margin: '0 0 var(--space-3)' }}>
                  🟡 Due today
                </h2>
                {grouped.dueToday.map((r) => renderRow(r, 'due'))}
              </section>
            </ScrollReveal>
          )}

          {grouped.upcoming.length > 0 && (
            <ScrollReveal>
              <section style={{ marginBottom: 'var(--space-5)' }}>
                <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: '0 0 var(--space-3)' }}>
                  📅 Upcoming
                </h2>
                {grouped.upcoming.slice(0, 15).map((r) => renderRow(r, 'upcoming'))}
              </section>
            </ScrollReveal>
          )}

          {grouped.done.length > 0 && (
            <ScrollReveal>
              <section style={{ marginBottom: 'var(--space-5)' }}>
                <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-success)', margin: '0 0 var(--space-3)' }}>
                  ✅ Recently completed
                </h2>
                {grouped.done.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      padding: '8px var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-surface-muted)',
                      border: '2px solid var(--color-border-muted)',
                      marginBottom: 6,
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{topicLabel(r.topicId)}</span>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', fontWeight: 700 }}>
                      Rev {r.stage} · {(r.completedAt ?? '').slice(0, 10)}
                    </span>
                  </div>
                ))}
              </section>
            </ScrollReveal>
          )}

          {revisions.length === 0 && (
            <div className="comic-card" style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
              <p style={{ fontWeight: 700, marginBottom: 8 }}>
                No revision schedule yet.
              </p>
              <p style={{ color: 'var(--color-text-tertiary)', marginBottom: 'var(--space-4)' }}>
                Start learning a topic on the roadmap — revisions are scheduled automatically at day 1/3/7/14/30.
              </p>
              <Link href="/java-roadmap" className="comic-btn comic-btn--primary">Open Java Roadmap</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
