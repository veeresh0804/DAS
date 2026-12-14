'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import {
  fetchInterviewProgress,
  updateInterviewQuestion,
} from '@/lib/db/java';
import type { InterviewProgressRecord } from '@/lib/db/java';
import { INTERVIEW_QUESTIONS, INTERVIEW_CATEGORIES } from '@/lib/curriculum/interviewQuestions';
import type { InterviewQuestion } from '@/lib/curriculum/interviewQuestions';
import ScrollReveal from '@/components/ui/ScrollReveal';

type Phase = 'setup' | 'running' | 'results';

interface SimResult {
  question: InterviewQuestion;
  score: number;
  timedOut: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function SimulatePage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [progress, setProgress] = useState<Record<string, InterviewProgressRecord>>({});
  const [phase, setPhase] = useState<Phase>('setup');
  const [category, setCategory] = useState<string>('all');
  const [questionCount, setQuestionCount] = useState(5);
  const [secondsPerQuestion, setSecondsPerQuestion] = useState(90);
  const [pressureMode, setPressureMode] = useState(false);

  const [queue, setQueue] = useState<InterviewQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [rating, setRating] = useState(false); // self-scoring sub-step
  const [results, setResults] = useState<SimResult[]>([]);
  const [savingScore, setSavingScore] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    fetchInterviewProgress(user.id).then(setProgress);
  }, [user?.id]);

  const current = queue[idx];

  const pickQuestions = useCallback((): InterviewQuestion[] => {
    const pool = INTERVIEW_QUESTIONS.filter((q) => category === 'all' || q.category === category);
    // Prioritize unattempted and low-confidence questions — that is where growth is.
    const scored = pool.map((q) => {
      const rec = progress[q.id];
      if (!rec || rec.answerStatus === 'not_started') return { q, w: 0 };
      if (rec.answerStatus === 'needs_revision') return { q, w: 1 };
      return { q, w: 6 - rec.confidence }; // confidence 5 → weight 1
    });
    scored.sort((a, b) => a.w - b.w);
    const topHalf = scored.slice(0, Math.max(questionCount * 2, Math.ceil(scored.length / 2)));
    return shuffle(topHalf).slice(0, Math.min(questionCount, topHalf.length)).map((s) => s.q);
  }, [category, progress, questionCount]);

  const start = () => {
    const picked = pickQuestions();
    if (picked.length === 0) {
      addToast('No questions in this category', 'error');
      return;
    }
    setQueue(picked);
    setResults([]);
    setIdx(0);
    setTimeLeft(secondsPerQuestion);
    setRevealed(false);
    setRating(false);
    setPhase('running');
  };

  // Countdown timer
  useEffect(() => {
    if (phase !== 'running' || rating) return;
    if (timeLeft <= 0) {
      setRating(true); // force scoring step when time expires
      return;
    }
    const t = setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, rating, timeLeft]);

  const finishCurrent = useCallback(
    async (score: number) => {
      const q = current;
      const result: SimResult = { question: q, score, timedOut: timeLeft <= 0 };
      const nextResults = [...results, result];
      setResults(nextResults);

      if (user?.id) {
        setSavingScore(true);
        try {
          const status = score >= 4 ? 'answered' : 'needs_revision';
          const rec = await updateInterviewQuestion(user.id, q.id, {
            answerStatus: status,
            confidence: score,
          });
          setProgress((cur) => ({ ...cur, [q.id]: rec }));
        } catch {
          addToast('Could not save result for this question', 'error');
        } finally {
          setSavingScore(false);
        }
      }

      if (idx + 1 >= queue.length) {
        setPhase('results');
      } else {
        setIdx(idx + 1);
        setTimeLeft(secondsPerQuestion);
        setRevealed(false);
        setRating(false);
      }
    },
    [current, results, idx, queue.length, secondsPerQuestion, timeLeft, user, addToast]
  );

  const avgScore = useMemo(
    () => (results.length > 0 ? results.reduce((s, r) => s + r.score, 0) / results.length : 0),
    [results]
  );

  const verdict =
    avgScore >= 4.5
      ? { emoji: '🏆', label: 'Interview ready', color: 'var(--color-success)' }
      : avgScore >= 3.5
        ? { emoji: '✅', label: 'Solid — polish the weak ones', color: 'var(--color-accent-green)' }
        : avgScore >= 2.5
          ? { emoji: '⚠️', label: 'Needs another revision', color: 'var(--color-warning)' }
          : { emoji: '🔴', label: 'Back to fundamentals', color: 'var(--color-danger)' };

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to run a mock interview.</p>
      </div>
    );
  }

  const chipStyle = (active: boolean) =>
    `${active ? 'comic-btn comic-btn--primary' : 'comic-btn comic-btn--ghost'}`;

  return (
    <div style={{ paddingBottom: 80, maxWidth: 780, margin: '0 auto' }}>
      <ScrollReveal>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-1)' }}>
          <Link href="/interview" style={{ fontWeight: 700, fontSize: 'var(--font-size-sm)', color: 'var(--color-accent-blue)', textDecoration: 'none' }}>
            ← Interview Tracker
          </Link>
        </div>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
          Mock Interview Simulator
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 var(--space-5)' }}>
          Timed questions, no notes, answer out loud. The simulator targets your weakest categories first.
        </p>
      </ScrollReveal>

      {/* ---------- SETUP ---------- */}
      {phase === 'setup' && (
        <ScrollReveal>
          <div className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div>
              <p style={{ margin: '0 0 8px', fontWeight: 700 }}>Category</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <button className={chipStyle(category === 'all')} onClick={() => setCategory('all')} style={{ minHeight: 36, fontSize: 'var(--font-size-sm)' }}>
                  Mixed
                </button>
                {INTERVIEW_CATEGORIES.map((cat) => (
                  <button key={cat} className={chipStyle(category === cat)} onClick={() => setCategory(cat)} style={{ minHeight: 36, fontSize: 'var(--font-size-sm)' }}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)' }}>
              <div>
                <p style={{ margin: '0 0 8px', fontWeight: 700 }}>Questions</p>
                {[3, 5, 8].map((n) => (
                  <button key={n} className={chipStyle(questionCount === n)} onClick={() => setQuestionCount(n)} style={{ marginRight: 6, minWidth: 46, minHeight: 38 }}>
                    {n}
                  </button>
                ))}
              </div>
              <div>
                <p style={{ margin: '0 0 8px', fontWeight: 700 }}>Time per question</p>
                {[45, 90, 150].map((sec) => (
                  <button key={sec} className={chipStyle(secondsPerQuestion === sec)} onClick={() => setSecondsPerQuestion(sec)} style={{ marginRight: 6, minWidth: 64, minHeight: 38 }}>
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setPressureMode(!pressureMode)}
              aria-pressed={pressureMode}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                textAlign: 'left',
                background: pressureMode ? 'var(--tint-red)' : 'var(--color-surface-muted)',
                border: '2px solid var(--color-border-dark)',
                borderRadius: 'var(--radius-md)',
                padding: '10px 12px',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 5,
                  border: '2px solid var(--color-border-dark)',
                  background: pressureMode ? 'var(--color-danger)' : 'var(--color-surface-white)',
                  flexShrink: 0,
                }}
              />
              <span>
                <strong style={{ display: 'block', fontSize: 'var(--font-size-sm)' }}>🔥 Pressure mode</strong>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                  Randomized order · no hints · timer keeps running
                </span>
              </span>
            </button>

            <button className="comic-btn comic-btn--primary" onClick={start} style={{ minHeight: 48, fontSize: 'var(--font-size-md)' }}>
              🎤 Start mock interview
            </button>
          </div>
        </ScrollReveal>
      )}

      {/* ---------- RUNNING ---------- */}
      {phase === 'running' && current && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
            <span className="comic-badge">
              Q{idx + 1}/{queue.length}
            </span>
            <span className="comic-badge">{current.category}</span>
            {!pressureMode && revealed && <span className="comic-badge" style={{ borderColor: 'var(--color-warning)' }}>hint used</span>}
            <span
              className="comic-badge"
              style={{
                marginLeft: 'auto',
                borderColor: timeLeft <= 15 ? 'var(--color-danger)' : undefined,
                color: timeLeft <= 15 ? 'var(--color-danger)' : undefined,
                fontSize: 'var(--font-size-md)',
              }}
            >
              ⏱ {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
            </span>
          </div>

          <div className="comic-progress" style={{ height: 8, marginBottom: 'var(--space-4)' }} aria-hidden="true">
            <div
              className="comic-progress__fill"
              style={{ width: `${(timeLeft / secondsPerQuestion) * 100}%`, background: timeLeft <= 15 ? 'var(--color-danger)' : undefined }}
            />
          </div>

          <div className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-5)' }}>
            <p style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--font-size-lg)', fontWeight: 700, lineHeight: 1.4 }}>
              {current.question}
            </p>

            {!pressureMode && !revealed && !rating && (
              <button className="comic-btn comic-btn--yellow" onClick={() => setRevealed(true)} style={{ minHeight: 40 }}>
                💡 Stuck? Show key points (costs a hint)
              </button>
            )}

            {(revealed || pressureMode) && !rating && (
              <>
                {revealed && (
                  <ul
                    style={{
                      margin: '0 0 var(--space-4)',
                      paddingLeft: 24,
                      background: 'var(--color-surface-muted)',
                      border: '2px solid var(--color-border-muted)',
                      borderRadius: 'var(--radius-md)',
                      padding: '10px 10px 10px 28px',
                    }}
                  >
                    {current.answerPoints.map((pt, i) => (
                      <li key={i} style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, marginBottom: 4 }}>{pt}</li>
                    ))}
                  </ul>
                )}
                <button className="comic-btn comic-btn--primary" onClick={() => setRating(true)} disabled={savingScore} style={{ minHeight: 44 }}>
                  ✅ I answered it aloud — score me
                </button>
              </>
            )}

            {rating && (
              <div style={{ borderTop: '2px dashed var(--color-border-muted)', paddingTop: 'var(--space-3)' }}>
                <p style={{ margin: '0 0 8px', fontWeight: 700, fontSize: 'var(--font-size-sm)' }}>
                  {timeLeft <= 0 ? '⏰ Time expired. Rate honestly:' : 'How strong was your answer?'}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {[
                    { s: 1, label: 'Blanked out' },
                    { s: 2, label: 'Scrappy' },
                    { s: 3, label: 'OK with gaps' },
                    { s: 4, label: 'Strong' },
                    { s: 5, label: 'Nailed it' },
                  ].map(({ s, label }) => (
                    <button
                      key={s}
                      className="comic-btn comic-btn--secondary"
                      disabled={savingScore}
                      onClick={() => finishCurrent(s)}
                      style={{ minHeight: 42 }}
                    >
                      {s} · {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {!rating && (
            <button
              onClick={() => setRating(true)}
              style={{ marginTop: 'var(--space-3)', background: 'none', border: 'none', color: 'var(--color-text-muted)', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit', fontSize: 'var(--font-size-xs)' }}
            >
              skip to scoring
            </button>
          )}
        </div>
      )}

      {/* ---------- RESULTS ---------- */}
      {phase === 'results' && (
        <ScrollReveal>
          <div className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-5)' }}>
            <div style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>
              <div style={{ fontFamily: 'var(--font-family-display)', fontSize: 56, fontWeight: 700 }}>{avgScore.toFixed(1)}<span style={{ fontSize: 24, color: 'var(--color-text-muted)' }}>/5</span></div>
              <strong style={{ fontSize: 'var(--font-size-md)', color: verdict.color }}>
                {verdict.emoji} {verdict.label}
              </strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 'var(--space-4)' }}>
              {results.map((r, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', padding: '8px 10px', borderRadius: 'var(--radius-md)', background: 'var(--color-surface-muted)', border: '2px solid var(--color-border-muted)' }}>
                  <span
                    style={{
                      width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 700, color: '#fff',
                      background: r.score >= 4 ? 'var(--color-success)' : r.score >= 3 ? 'var(--color-warning)' : 'var(--color-danger)',
                      border: '2px solid var(--color-border-dark)',
                    }}
                  >
                    {r.score}
                  </span>
                  <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, flex: 1 }}>{r.question.question}</span>
                  {r.timedOut && <span title="Time expired">⏰</span>}
                  {progress[r.question.id]?.answerStatus === 'needs_revision' && (
                    <span className="comic-badge" style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}>
                      flagged for revision
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <button className="comic-btn comic-btn--primary" onClick={start} style={{ minHeight: 44 }}>
                🔄 Run another mock
              </button>
              <Link href="/revision" className="comic-btn comic-btn--yellow" style={{ minHeight: 44 }}>
                🔁 Revise weak spots
              </Link>
              <Link href="/interview" className="comic-btn comic-btn--ghost" style={{ minHeight: 44 }}>
                Back to tracker
              </Link>
            </div>
          </div>
        </ScrollReveal>
      )}
    </div>
  );
}
