'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { fetchJavaTopicProgress, fetchInterviewProgress, fetchPracticeAttempts } from '@/lib/db/java';
import {
  companyReadinessPct,
  computeModuleScores,
} from '@/lib/analytics/javaOS';
import type { ModuleScore } from '@/lib/analytics/javaOS';
import type { InterviewQuestion } from '@/lib/curriculum/interviewQuestions';
import { INTERVIEW_QUESTIONS } from '@/lib/curriculum/interviewQuestions';
import { COMPANIES } from '@/lib/curriculum/companies';
import type {
  JavaTopicProgressRecord,
  InterviewProgressRecord,
  PracticeAttemptRecord,
} from '@/lib/db/java';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

function barColor(pct: number): string {
  return pct >= 75 ? 'var(--color-success)' : pct >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';
}

const QUESTION_CATEGORY_BY_ID: Record<string, string> = Object.fromEntries(
  INTERVIEW_QUESTIONS.map((q: InterviewQuestion) => [q.id, q.category])
);

export default function CompaniesPage() {
  const { user } = useAuth();
  const [progress, setProgress] = useState<Record<string, JavaTopicProgressRecord>>({});
  const [interviewProgress, setInterviewProgress] = useState<Record<string, InterviewProgressRecord>>({});
  const [attempts, setAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const hasData = Object.keys(progress).length > 0 || attempts.length > 0;

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    Promise.all([
      fetchJavaTopicProgress(user.id),
      fetchInterviewProgress(user.id),
      fetchPracticeAttempts(user.id),
    ])
      .then(([p, iq, a]) => {
        setProgress(p);
        setInterviewProgress(iq);
        setAttempts(a);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to see company readiness.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
        {Array.from({ length: 3 }).map((_, i) => (
          <SkeletonCard key={i} height={140} />
        ))}
      </div>
    );
  }

  const moduleScores = computeModuleScores(progress);

  const scored = COMPANIES.map((company) => ({
    company,
    pct: companyReadinessPct(company, moduleScores, interviewProgress, QUESTION_CATEGORY_BY_ID),
  })).sort((a, b) => b.pct - a.pct);

  return (
    <div style={{ paddingBottom: 80 }}>
      <ScrollReveal>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
          🏢 Company-Specific Prep
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 var(--space-4)' }}>
          Readiness measured only against what each company actually asks. Expand a company to see its focus areas.
        </p>
        {!hasData && (
          <div className="comic-card" style={{ background: 'var(--tint-yellow)', border: '3px solid var(--color-border-dark)', borderRadius: 'var(--radius-md)', padding: 'var(--space-3)' }}>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>
              📊 No progress data yet — scores below are baselines. Set topic statuses on the roadmap and answer interview questions to sharpen them.
            </p>
          </div>
        )}
      </ScrollReveal>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', marginTop: hasData ? undefined : 'var(--space-4)' }}>
        {scored.map(({ company, pct }) => {
          const isOpen = expanded === company.id;
          const focusScores = company.focusModules.map(
            (mod) => moduleScores.find((m) => m.module === mod)?.pct ?? 0
          );
          const weakestFocus = company.focusModules[focusScores.indexOf(Math.min(...focusScores))];

          return (
            <ScrollReveal key={company.id}>
              <div
                className="comic-card"
                style={{
                  background: 'var(--color-surface-panel)',
                  border: '3px solid var(--color-border-dark)',
                  boxShadow: 'var(--shadow-1)',
                  borderRadius: 'var(--radius-lg)',
                }}
              >
                <button
                  onClick={() => setExpanded(isOpen ? null : company.id)}
                  aria-expanded={isOpen}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    padding: 'var(--space-3) var(--space-4)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    color: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                    <strong style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-md)', flexShrink: 0 }}>
                      {company.name}
                    </strong>
                    <span className="comic-badge" style={{ fontSize: 'var(--font-size-xs)' }}>{company.style}</span>
                    <span
                      style={{
                        marginLeft: 'auto',
                        fontFamily: 'var(--font-family-display)',
                        fontSize: 'var(--font-size-lg)',
                        color: barColor(pct),
                      }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="comic-progress" style={{ height: 10, marginTop: 8 }}>
                    <div className="comic-progress__fill" style={{ width: `${pct}%` }} />
                  </div>
                </button>

                {isOpen && (
                  <div style={{ borderTop: '2px dashed var(--color-border-muted)', padding: 'var(--space-3) var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                    <div>
                      <p style={{ margin: '0 0 6px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                        Focus modules
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {company.focusModules.map((mod) => {
                          const score = moduleScores.find((m) => m.module === mod)?.pct ?? 0;
                          return (
                            <span
                              key={mod}
                              className="comic-badge"
                              style={{ borderColor: barColor(score), color: barColor(score), fontSize: 'var(--font-size-xs)' }}
                            >
                              {mod} · {score}%
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p style={{ margin: '0 0 6px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                        Interview categories they probe
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {company.interviewCategories.map((cat) => (
                          <span key={cat} className="comic-badge comic-badge--blue" style={{ fontSize: 'var(--font-size-xs)' }}>{cat}</span>
                        ))}
                      </div>
                    </div>

                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      {company.notes.map((note, i) => (
                        <li key={i} style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, marginBottom: 4 }}>{note}</li>
                      ))}
                    </ul>

                    <p
                      style={{
                        margin: 0,
                        background: 'var(--tint-red)',
                        border: '2px solid var(--color-border-dark)',
                        borderRadius: 'var(--radius-md)',
                        padding: '8px 10px',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 700,
                      }}
                    >
                      🎯 Highest-leverage move for {company.name.split(' / ')[0]}: raise <strong>{weakestFocus}</strong> ({Math.min(...focusScores)}%) — it carries{' '}
                      {Math.round((1 / company.focusModules.length) * 70)}% of this readiness score.
                    </p>
                  </div>
                )}
              </div>
            </ScrollReveal>
          );
        })}
      </div>
    </div>
  );
}
