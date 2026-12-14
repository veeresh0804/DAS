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
  detectConfidenceMismatches,
  computeGrowthVelocity,
  computeLearningDNA,
  computeBadges,
  pctBar,
} from '@/lib/analytics/javaOS';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

const COMPONENT_COLORS: Record<string, string> = {
  knowledge: 'var(--color-accent-blue)',
  coding: 'var(--color-accent-green)',
  solving: 'var(--color-accent-purple)',
  interview: 'var(--color-accent-yellow)',
  retention: 'var(--color-accent-secondary)',
  consistency: 'var(--color-danger)',
};

function barColor(pct: number): string {
  return pct >= 75 ? 'var(--color-success)' : pct >= 50 ? 'var(--color-warning)' : 'var(--color-danger)';
}

export default function ReadinessPage() {
  const { user } = useAuth();

  const [progress, setProgress] = useState<Record<string, JavaTopicProgressRecord>>({});
  const [attempts, setAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [revisions, setRevisions] = useState<RevisionRecord[]>([]);
  const [interviewProgress, setInterviewProgress] = useState<Record<string, InterviewProgressRecord>>({});
  const [sessions, setSessions] = useState<StudySessionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    Promise.all([
      fetchJavaTopicProgress(user.id),
      fetchPracticeAttempts(user.id),
      fetchRevisions(user.id),
      fetchInterviewProgress(user.id),
      fetchStudySessions(user.id, 120),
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

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to view your readiness score.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} height={140} />
        ))}
      </div>
    );
  }

  const readiness = computeReadiness({ progress, attempts, revisions, interviewProgress, sessions });
  const weakAreas = detectWeakAreas(attempts, progress);
  const mismatches = detectConfidenceMismatches(attempts, progress);
  const velocity = computeGrowthVelocity(attempts);
  const dna = computeLearningDNA(attempts, progress);

  return (
    <div style={{ paddingBottom: 80, maxWidth: 920, margin: '0 auto' }}>
      {/* Hero */}
      <ScrollReveal>
        <div
          className="comic-card comic-card--accent"
          style={{
            padding: 'var(--space-5)',
            textAlign: 'center',
            background: 'var(--color-hero-gradient)',
            border: '3px solid var(--color-border-dark)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
            marginBottom: 'var(--space-5)',
          }}
        >
          <p style={{ margin: 0, fontSize: 'var(--font-size-md)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', color: '#fff' }}>
            Placement Readiness
          </p>
          <div style={{ fontFamily: 'var(--font-family-display)', fontSize: 72, fontWeight: 700, color: '#fff', textShadow: '3px 3px 0 var(--color-border-dark)', lineHeight: 1.1 }}>
            {readiness.trueReadiness}%
          </div>
          <div className="comic-progress" style={{ height: 16, maxWidth: 480, margin: '0 auto var(--space-2)' }}>
            <div className="comic-progress__fill" style={{ width: `${readiness.trueReadiness}%` }} />
          </div>
          <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.9)', fontWeight: 700 }}>
            Completion ≠ readiness — this score blends knowledge, practice, interviews and revision.
          </p>
        </div>
      </ScrollReveal>

      {/* Bottleneck + next action */}
      {(readiness.bottleneck || !readiness.hasEnoughData) && (
        <ScrollReveal>
          <div
            style={{
              background: 'var(--tint-red)',
              border: '3px solid var(--color-border-dark)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-sm)',
              padding: 'var(--space-4)',
              marginBottom: 'var(--space-5)',
            }}
          >
            {!readiness.hasEnoughData && (
              <p style={{ margin: '0 0 8px', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                📊 Only {attempts.length} practice attempt{attempts.length === 1 ? '' : 's'} logged — log attempts on topic cards for accurate ability scores.
              </p>
            )}
            {readiness.bottleneck && (
              <>
                <strong style={{ display: 'block', marginBottom: 6, fontSize: 'var(--font-size-md)' }}>
                  ⚠️ Biggest bottleneck: {readiness.bottleneck.label} ({readiness.bottleneck.pct}%)
                </strong>
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-primary)' }}>
                  🎯 Recommended next action: {readiness.recommendedAction}
                </p>
              </>
            )}
          </div>
        </ScrollReveal>
      )}

      {/* Component breakdown */}
      <ScrollReveal>
        <section className="comic-card" style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', marginBottom: 'var(--space-5)' }}>
          <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>Score breakdown</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {readiness.components.map((c) => (
              <div key={c.key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)', fontWeight: 700, marginBottom: 2 }}>
                  <span>{c.label}</span>
                  <span style={{ color: barColor(c.pct) }}>{c.pct}%</span>
                </div>
                <div className="comic-progress" style={{ height: 12 }}>
                  <div className="comic-progress__fill" style={{ width: `${c.pct}%`, background: COMPONENT_COLORS[c.key] }} />
                </div>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                  weight {Math.round(c.weight * 100)}%{c.detail ? ` · ${c.detail}` : ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Module scores */}
      <ScrollReveal>
        <section className="comic-card" style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', marginBottom: 'var(--space-5)' }}>
          <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>Module knowledge</h2>
          {readiness.moduleScores.map((m) => (
            <div key={m.module} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 8 }}>
              <span style={{ width: 170, flexShrink: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{m.module}</span>
              <code style={{ flex: 1, fontSize: 13, letterSpacing: -1, whiteSpace: 'nowrap', overflow: 'hidden' }} aria-hidden="true">
                {pctBar(m.pct)}
              </code>
              <strong style={{ width: 44, textAlign: 'right', color: barColor(m.pct), fontSize: 'var(--font-size-sm)' }}>{m.pct}%</strong>
            </div>
          ))}
        </section>
      </ScrollReveal>

      {/* Weakness detection */}
      <ScrollReveal>
        <section className="comic-card" style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', marginBottom: 'var(--space-5)' }}>
          <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>🔥 Weak areas</h2>
          {weakAreas.length === 0 ? (
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
              No weak areas detected yet (needs ≥4 logged attempts per topic with accuracy below 65%).
            </p>
          ) : (
            weakAreas.map((w) => (
              <div key={w.key} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: w.accuracyPct < 50 ? 'var(--color-danger)' : 'var(--color-warning)', border: '2px solid var(--color-border-dark)', flexShrink: 0 }} />
                <span style={{ width: 180, flexShrink: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{w.label}</span>
                <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
                  Accuracy {w.accuracyPct}% ({w.independentSolves}/{w.total})
                </span>
                <Link href="/java-roadmap" style={{ marginLeft: 'auto', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-accent-blue)' }}>
                  Drill →
                </Link>
              </div>
            ))
          )}
        </section>
      </ScrollReveal>

      {/* Confidence mismatch */}
      {mismatches.length > 0 && (
        <ScrollReveal>
          <section
            style={{
              background: 'var(--tint-yellow)',
              border: '3px solid var(--color-border-dark)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-sm)',
              padding: 'var(--space-4)',
              marginBottom: 'var(--space-5)',
            }}
          >
            <h2 style={{ margin: '0 0 var(--space-2)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>
              🧠 Am I overestimating myself?
            </h2>
            {mismatches.map((m) => (
              <div key={m.key} style={{ marginBottom: 10 }}>
                <p style={{ margin: '0 0 2px', fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>
                  {m.severity === 'high' ? '🚨' : '⚠️'} Confidence mismatch: <strong>{m.label}</strong>
                </p>
                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                  You rated it {m.selfConfidence}/5, but accuracy is {m.accuracyPct}% → review it, solve 3 Easy problems, take the interview quiz.
                </p>
              </div>
            ))}
          </section>
        </ScrollReveal>
      )}

      {/* Growth velocity */}
      {velocity.length > 0 && (
        <ScrollReveal>
          <section className="comic-card" style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', marginBottom: 'var(--space-5)' }}>
            <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>📈 Skill growth velocity</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
              {velocity.slice(0, 6).map((v) => {
                const fast = v.deltaPp >= 15;
                return (
                  <div key={v.key} style={{ border: '2px solid var(--color-border-muted)', borderRadius: 'var(--radius-md)', padding: '10px 12px', background: 'var(--color-surface-muted)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 'var(--font-size-sm)' }}>{v.label}</strong>
                      <span
                        className="comic-badge"
                        style={{ borderColor: fast ? 'var(--color-success)' : v.deltaPp <= 5 ? 'var(--color-warning)' : 'var(--color-border-default)', color: fast ? 'var(--color-success)' : v.deltaPp <= 5 ? 'var(--color-warning)' : 'inherit' }}
                      >
                        {fast ? '🚀' : v.deltaPp <= 5 ? '🐢' : '➡️'} {v.deltaPp >= 0 ? '+' : ''}{v.deltaPp}pp
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 4, marginTop: 8, alignItems: 'flex-end', height: 40 }}>
                      {v.weekly.map((wk, i) => (
                        <div key={`${v.key}-${i}`} title={`${wk.label}: ${wk.pct}%`} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                          <div
                            style={{
                              height: `${Math.max(6, wk.pct)}%`,
                              background: 'var(--color-accent-blue)',
                              border: '2px solid var(--color-border-dark)',
                              borderRadius: 3,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
                      early {v.earlyPct}% → recent {v.recentPct}% · {v.totalAttempts} attempts
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* Learning DNA */}
      <ScrollReveal>
        <section className="comic-card" style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)' }}>
          <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>🧬 Learning DNA</h2>
          {dna.totalAttempts === 0 ? (
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
              Log practice attempts on the roadmap to reveal how you learn.
            </p>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-3)' }}>
                <span className="comic-badge comic-badge--solved">{dna.independentSolvePct}% independent solves</span>
                <span className="comic-badge comic-badge--blue">💡 hints on {dna.hintPct}%</span>
                <span className="comic-badge" style={{ borderColor: dna.solutionViewedPct > 30 ? 'var(--color-danger)' : undefined }}>
                  👀 solutions viewed {dna.solutionViewedPct}%
                </span>
                {dna.avgFirstAttemptMin != null && <span className="comic-badge">⏱ avg first try {dna.avgFirstAttemptMin} min</span>}
                {dna.retrySuccessPct != null && <span className="comic-badge comic-badge--xp">🔁 retry success {dna.retrySuccessPct}%</span>}
              </div>
              {dna.strongAreas.length > 0 && (
                <p style={{ margin: '0 0 4px', fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>
                  ✓ Strong: {dna.strongAreas.join(' · ')}
                </p>
              )}
              {dna.weakAreas.length > 0 && (
                <p style={{ margin: '0 0 8px', fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-danger)' }}>
                  ⚠ Weak: {dna.weakAreas.join(' · ')}
                </p>
              )}
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {dna.behaviors.map((b, i) => (
                  <li key={i} style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: 2 }}>{b}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      </ScrollReveal>

      {/* Badges */}
      <ScrollReveal>
        <section className="comic-card" style={{ padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', marginTop: 'var(--space-5)' }}>
          <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)' }}>🏆 Mastery badges</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-2)' }}>
            {computeBadges({ progress, attempts, revisions, interviewProgress, sessions }).map((badge) => (
              <div
                key={badge.key}
                title={badge.description}
                style={{
                  border: `3px solid ${badge.earned ? 'var(--color-accent-yellow)' : 'var(--color-border-muted)'}`,
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 12px',
                  background: badge.earned ? 'var(--tint-yellow)' : 'var(--color-surface-muted)',
                  opacity: badge.earned ? 1 : 0.75,
                }}
              >
                <strong style={{ display: 'block', fontSize: 'var(--font-size-sm)' }}>
                  {badge.earned ? '🏆' : '🔒'} {badge.title}
                </strong>
                <span style={{ display: 'block', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', marginBottom: 6 }}>
                  {badge.description}
                </span>
                {!badge.earned && (
                  <>
                    <div className="comic-progress" style={{ height: 8 }}>
                      <div className="comic-progress__fill" style={{ width: `${badge.progressPct}%` }} />
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-text-muted)' }}>{badge.progressPct}%</span>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* CTA */}
      <ScrollReveal>
        <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'center', flexWrap: 'wrap', marginTop: 'var(--space-5)' }}>
          <Link href="/plan" className="comic-btn comic-btn--primary">🤖 Get tomorrow&apos;s plan</Link>
          <Link href="/revision" className="comic-btn comic-btn--yellow">🔁 Clear revisions</Link>
          <Link href="/java-roadmap" className="comic-btn comic-btn--blue">📚 Study a topic</Link>
        </div>
      </ScrollReveal>
    </div>
  );
}
