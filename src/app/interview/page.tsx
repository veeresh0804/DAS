'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import {
  fetchInterviewProgress,
  updateInterviewQuestion,
} from '@/lib/db/java';
import type { InterviewProgressRecord, InterviewAnswerStatus } from '@/lib/db/java';
import { INTERVIEW_QUESTIONS, INTERVIEW_CATEGORIES } from '@/lib/curriculum/interviewQuestions';
import { getJavaTopic } from '@/lib/curriculum/javaRoadmap';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';
import ConfidenceStars from '@/components/javaOS/ConfidenceStars';

type StatusFilter = 'all' | 'needs_revision' | 'answered' | 'not_started';

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'not_started', label: 'Not started' },
  { key: 'needs_revision', label: 'Needs revision' },
  { key: 'answered', label: 'Answered' },
];

const STATUS_META: Record<InterviewAnswerStatus, { label: string; color: string }> = {
  not_started: { label: 'Not started', color: 'var(--color-text-tertiary)' },
  needs_revision: { label: 'Needs revision', color: 'var(--color-danger)' },
  answered: { label: 'Answered', color: 'var(--color-success)' },
};

export default function InterviewPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [progress, setProgress] = useState<Record<string, InterviewProgressRecord>>({});
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    fetchInterviewProgress(user.id)
      .then(setProgress)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const handleUpdate = async (
    questionId: string,
    updates: Partial<Pick<InterviewProgressRecord, 'answerStatus' | 'confidence'>>
  ) => {
    if (!user?.id) return;
    const prev = progress[questionId] ?? { questionId, answerStatus: 'not_started' as InterviewAnswerStatus, confidence: 0, lastReviewed: null };
    const prevMap = progress;
    setProgress({ ...progress, [questionId]: { ...prev, ...updates } });
    setBusy(questionId);
    try {
      const next = await updateInterviewQuestion(user.id, questionId, updates);
      setProgress((cur) => ({ ...cur, [questionId]: next }));
    } catch {
      setProgress(prevMap);
      addToast('Failed to save', 'error');
    } finally {
      setBusy(null);
    }
  };

  const toggleReveal = (id: string) => {
    setRevealed((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const stats = useMemo(() => {
    const total = INTERVIEW_QUESTIONS.length;
    let answered = 0;
    let needsRevision = 0;
    let confSum = 0;
    let confCount = 0;
    for (const q of INTERVIEW_QUESTIONS) {
      const rec = progress[q.id];
      if (!rec) continue;
      if (rec.answerStatus === 'answered') answered += 1;
      if (rec.answerStatus === 'needs_revision') needsRevision += 1;
      if (rec.confidence > 0) {
        confSum += rec.confidence;
        confCount += 1;
      }
    }
    return {
      total,
      answered,
      needsRevision,
      avgConfidence: confCount > 0 ? Math.round((confSum / confCount) * 10) / 10 : 0,
    };
  }, [progress]);

  const visible = useMemo(
    () =>
      INTERVIEW_QUESTIONS.filter((q) => {
        if (category !== 'all' && q.category !== category) return false;
        if (statusFilter === 'all') return true;
        return (progress[q.id]?.answerStatus ?? 'not_started') === statusFilter;
      }),
    [category, statusFilter, progress]
  );

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to track interview questions.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      <ScrollReveal>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
          Interview Tracker
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 var(--space-4)' }}>
          Attempt the answer aloud first — reveal only to check. A topic counts as interview ready at confidence 4+.
        </p>
        <Link href="/interview/simulate" className="comic-btn comic-btn--primary" style={{ minHeight: 44, marginBottom: 'var(--space-4)', display: 'inline-flex' }}>
          🎤 Start mock interview
        </Link>
        <Link href="/interview/coding" style={{display:'inline-block',margin:'0 16px 16px',color:'var(--color-text-primary)',fontWeight:700}}>Start timed coding practice →</Link>
      </ScrollReveal>

      <ScrollReveal>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
          <span className="comic-badge comic-badge--solved">✅ {stats.answered}/{stats.total} answered</span>
          <span className="comic-badge" style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}>
            🔴 {stats.needsRevision} need revision
          </span>
          <span className="comic-badge comic-badge--xp">⭐ avg confidence {stats.avgConfidence}/5</span>
        </div>
      </ScrollReveal>

      {/* Filters */}
      <ScrollReveal>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              className={category === 'all' ? 'comic-btn comic-btn--secondary' : 'comic-btn comic-btn--ghost'}
              onClick={() => setCategory('all')}
              style={{ minHeight: 34, fontSize: 'var(--font-size-xs)' }}
            >
              All topics
            </button>
            {INTERVIEW_CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={category === cat ? 'comic-btn comic-btn--secondary' : 'comic-btn comic-btn--ghost'}
                onClick={() => setCategory(cat)}
                style={{ minHeight: 34, fontSize: 'var(--font-size-xs)' }}
              >
                {cat}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                className={statusFilter === f.key ? 'comic-btn comic-btn--primary' : 'comic-btn comic-btn--ghost'}
                onClick={() => setStatusFilter(f.key)}
                style={{ minHeight: 34, fontSize: 'var(--font-size-xs)' }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </ScrollReveal>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCard key={i} height={120} />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="comic-card" style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
          <p style={{ fontWeight: 700 }}>No questions match these filters.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {visible.map((q) => {
            const rec = progress[q.id];
            const status = rec?.answerStatus ?? 'not_started';
            const sm = STATUS_META[status];
            const isOpen = revealed.has(q.id);
            return (
              <ScrollReveal key={q.id}>
                <div
                  className="comic-card"
                  style={{
                    background: 'var(--color-surface-panel)',
                    border: '3px solid var(--color-border-dark)',
                    boxShadow: 'var(--shadow-1)',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-3)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 8 }}>
                    <span
                      className="comic-badge"
                      style={{
                        background: sm.color,
                        color: '#fff',
                        borderColor: 'var(--color-border-dark)',
                      }}
                    >
                      {sm.label}
                    </span>
                    <span className="comic-badge">{q.category}</span>
                    {q.topicId && getJavaTopic(q.topicId) && (
                      <span className="comic-badge comic-badge--blue">📘 {getJavaTopic(q.topicId)!.title}</span>
                    )}
                    {rec?.lastReviewed && (
                      <span style={{ marginLeft: 'auto', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                        last reviewed {rec.lastReviewed.slice(0, 10)}
                      </span>
                    )}
                  </div>

                  <p style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-md)', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                    {q.question}
                  </p>

                  <button
                    className={isOpen ? 'comic-btn comic-btn--ghost' : 'comic-btn comic-btn--yellow'}
                    onClick={() => toggleReveal(q.id)}
                    style={{ minHeight: 36, fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-3)' }}
                  >
                    {isOpen ? 'Hide key points' : '💡 Reveal key points (attempt first!)'}
                  </button>

                  {isOpen && (
                    <ul
                      style={{
                        margin: '0 0 var(--space-3)',
                        paddingLeft: 20,
                        background: 'var(--color-surface-muted)',
                        border: '2px solid var(--color-border-muted)',
                        borderRadius: 'var(--radius-md)',
                        padding: '10px 10px 10px 28px',
                      }}
                    >
                      {q.answerPoints.map((pt, i) => (
                        <li key={i} style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>
                          {pt}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                    <ConfidenceStars
                      value={rec?.confidence ?? 0}
                      onChange={(v) => handleUpdate(q.id, { confidence: v })}
                      disabled={busy === q.id}
                      size={18}
                    />
                    <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
                      {(Object.keys(STATUS_META) as InterviewAnswerStatus[])
                        .filter((s) => s !== 'not_started')
                        .map((s) => (
                          <button
                            key={s}
                            disabled={busy === q.id || status === s}
                            onClick={() => handleUpdate(q.id, { answerStatus: s })}
                            style={{
                              fontSize: 'var(--font-size-xs)',
                              fontWeight: 700,
                              padding: '5px 10px',
                              borderRadius: 'var(--radius-pill)',
                              cursor: busy === q.id ? 'wait' : 'pointer',
                              background: status === s ? STATUS_META[s].color : 'var(--color-surface-white)',
                              color: status === s ? '#fff' : 'var(--color-text-primary)',
                              border: '2px solid var(--color-border-dark)',
                              opacity: busy === q.id ? 0.6 : 1,
                            }}
                          >
                            {STATUS_META[s].label}
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      )}
    </div>
  );
}
