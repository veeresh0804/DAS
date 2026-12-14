'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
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
import { generateStudyPlan } from '@/lib/analytics/javaOS';
import type { StudyPlan } from '@/lib/analytics/javaOS';
import ScrollReveal from '@/components/ui/ScrollReveal';

const BLOCK_ICON: Record<string, string> = {
  revision: '🔁',
  weakness: '🎯',
  learning: '📖',
  dsa: '🧩',
  interview: '🎤',
};

export default function PlanPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [progress, setProgress] = useState<Record<string, JavaTopicProgressRecord>>({});
  const [attempts, setAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [revisions, setRevisions] = useState<RevisionRecord[]>([]);
  const [interviewProgress, setInterviewProgress] = useState<Record<string, InterviewProgressRecord>>({});
  const [sessions, setSessions] = useState<StudySessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [capacityHours, setCapacityHours] = useState(6);
  const [plan, setPlan] = useState<StudyPlan | null>(null);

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
      .then(([p, a, r, iq, s]) => {
        setProgress(p);
        setAttempts(a);
        setRevisions(r);
        setInterviewProgress(iq);
        setSessions(s);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  useEffect(() => {
    if (loading) return;
    setPlan(
      generateStudyPlan({ progress, attempts, revisions, interviewProgress, sessions, capacityHours })
    );
  }, [loading, progress, attempts, revisions, interviewProgress, sessions, capacityHours]);

  const totalMinutes = plan?.blocks.reduce((s, b) => s + b.minutes, 0) ?? 0;

  const copyPrompt = async () => {
    if (!plan) return;
    try {
      await navigator.clipboard.writeText(plan.prompt);
      addToast('Tutor prompt copied — paste it into ChatGPT', 'success');
    } catch {
      addToast('Could not access clipboard', 'error');
    }
  };

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to generate your plan.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80, maxWidth: 820, margin: '0 auto' }}>
      <ScrollReveal>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
          AI Study Planner
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 var(--space-4)' }}>
          Built from your weak areas, revision backlog, priorities and consistency — not guesswork.
        </p>
      </ScrollReveal>

      {/* Capacity control */}
      <ScrollReveal>
        <div className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-sm)', borderRadius: 'var(--radius-md)', padding: 'var(--space-3)', marginBottom: 'var(--space-5)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <label htmlFor="capacity" style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>
            Time available:
          </label>
          {[3, 4, 6, 8].map((h) => (
            <button
              key={h}
              id={h === capacityHours ? 'capacity' : undefined}
              onClick={() => setCapacityHours(h)}
              className={capacityHours === h ? 'comic-btn comic-btn--primary' : 'comic-btn comic-btn--ghost'}
              style={{ minHeight: 36 }}
            >
              {h}h
            </button>
          ))}
          <span className="comic-badge comic-badge--xp" style={{ marginLeft: 'auto' }}>
            ⏱ {Math.floor(totalMinutes / 60)}h {totalMinutes % 60 > 0 ? `${totalMinutes % 60}m` : ''} planned
          </span>
        </div>
      </ScrollReveal>

      {loading || !plan ? (
        <p style={{ fontWeight: 700, color: 'var(--color-text-tertiary)' }}>Analyzing your data…</p>
      ) : (
        <>
          {/* Plan blocks */}
          <ScrollReveal>
            <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>
              {plan.blocks.map((b, i) => (
                <div
                  key={`${b.kind}-${i}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    background: 'var(--color-surface-panel)',
                    border: '3px solid var(--color-border-dark)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-sm)',
                    padding: 'var(--space-3) var(--space-4)',
                  }}
                >
                  <span style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-xl)', color: 'var(--color-text-muted)', width: 28 }}>
                    {i + 1}
                  </span>
                  <span style={{ fontSize: 22 }}>{BLOCK_ICON[b.kind]}</span>
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <strong style={{ display: 'block', fontSize: 'var(--font-size-md)', color: 'var(--color-text-primary)' }}>{b.title}</strong>
                    <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>{b.reason}</span>
                  </div>
                  <span className="comic-badge comic-badge--xp">⏱ {b.minutes} min</span>
                </div>
              ))}
            </section>
          </ScrollReveal>

          {/* Session rules */}
          <ScrollReveal>
            <div className="comic-card comic-card--blue" style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-5)' }}>
              <strong style={{ display: 'block', marginBottom: 6 }}>Session rules:</strong>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>
                <li>Attempt every problem solo before any hint</li>
                <li>Log attempts on the roadmap card when done</li>
                <li>End the session by writing your main mistake in the study log</li>
              </ul>
              <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)', flexWrap: 'wrap' }}>
                <Link href="/study-sessions" className="comic-btn comic-btn--primary" style={{ minHeight: 40 }}>
                  📝 Log this session after
                </Link>
                <Link href="/readiness" className="comic-btn comic-btn--ghost" style={{ minHeight: 40 }}>
                  🎯 View readiness
                </Link>
              </div>
            </div>
          </ScrollReveal>

          {/* ChatGPT prompt */}
          <ScrollReveal>
            <section className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-2)' }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>
                  🤖 Deep-dive prompt for your AI tutor
                </h2>
                <button className="comic-btn comic-btn--yellow" onClick={copyPrompt} style={{ minHeight: 38 }}>
                  📋 Copy prompt
                </button>
              </div>
              <p style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
                Paste into ChatGPT for hints-first tutoring tailored to your stats. The plan above is generated locally; the AI adds exercises, quizzes and mock-interview pressure.
              </p>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  background: 'var(--color-surface-sunken)',
                  border: '2px solid var(--color-border-muted)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-3)',
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  fontFamily: 'var(--font-family-mono)',
                  maxHeight: 420,
                  overflowY: 'auto',
                  color: 'var(--color-text-primary)',
                }}
              >
                {plan.prompt}
              </pre>
            </section>
          </ScrollReveal>
        </>
      )}
    </div>
  );
}
