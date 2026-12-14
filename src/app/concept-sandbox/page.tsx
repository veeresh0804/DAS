'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { SANDBOX_DRILLS } from '@/lib/curriculum/sandboxDrills';
import type { SandboxDrill } from '@/lib/curriculum/sandboxDrills';
import { getJavaTopic } from '@/lib/curriculum/javaRoadmap';
import ScrollReveal from '@/components/ui/ScrollReveal';

const LS_KEY = 'das_sandbox_explained';

function loadExplained(userId: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`${LS_KEY}_${userId}`);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export default function ConceptSandboxPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [explained, setExplained] = useState<Set<string>>(new Set());
  const [openDrill, setOpenDrill] = useState<SandboxDrill | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [prediction, setPrediction] = useState('');

  useEffect(() => {
    setExplained(user?.id ? loadExplained(user.id) : new Set());
  }, [user?.id]);

  const markExplained = (id: string) => {
    const next = new Set(explained);
    next.add(id);
    setExplained(next);
    try {
      window.localStorage.setItem(`${LS_KEY}_${user?.id}`, JSON.stringify([...next]));
    } catch {
      // storage unavailable — session-only progress
    }
  };

  const open = (drill: SandboxDrill) => {
    setOpenDrill(drill);
    setRevealed(false);
    setPrediction('');
  };

  const reveal = () => {
    if (!openDrill) return;
    setRevealed(true);
    if (!explained.has(openDrill.id)) {
      markExplained(openDrill.id);
      addToast('Drill explained — active recall banked 💪', 'success');
    }
  };

  const doneCount = explained.size;
  const pct = Math.round((doneCount / SANDBOX_DRILLS.length) * 100);

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to use the sandbox.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80, maxWidth: 820, margin: '0 auto' }}>
      <ScrollReveal>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
          🧪 Concept Sandbox
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 var(--space-3)' }}>
          Predict the output BEFORE revealing. Getting it wrong is the point — that surprise is what makes it stick.
        </p>
        <div className="comic-progress" style={{ height: 12, maxWidth: 320, marginBottom: 6 }} aria-label="Drills explained">
          <div className="comic-progress__fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="comic-badge comic-badge--solved">
          ✅ {doneCount}/{SANDBOX_DRILLS.length} drills explained
        </span>
      </ScrollReveal>

      {/* Drill detail */}
      {openDrill ? (
        <ScrollReveal>
          <div style={{ marginTop: 'var(--space-4)' }}>
            <button
              onClick={() => setOpenDrill(null)}
              style={{ background: 'none', border: 'none', color: 'var(--color-accent-blue)', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit', fontSize: 'var(--font-size-sm)', padding: 0 }}
            >
              ← All drills
            </button>

            <div className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)', marginTop: 'var(--space-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-2)' }}>
                <strong style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-md)' }}>{openDrill.title}</strong>
                {getJavaTopic(openDrill.topicId) && (
                  <span className="comic-badge comic-badge--blue">📘 {getJavaTopic(openDrill.topicId)!.title}</span>
                )}
              </div>

              <pre
                style={{
                  margin: '0 0 var(--space-3)',
                  background: 'var(--color-surface-sunken)',
                  border: '2px solid var(--color-border-dark)',
                  borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-3)',
                  fontFamily: 'var(--font-family-mono)',
                  fontSize: 13,
                  lineHeight: 1.6,
                  overflowX: 'auto',
                  color: 'var(--color-text-primary)',
                }}
              >
                {openDrill.code}
              </pre>

              {!revealed ? (
                <>
                  <label htmlFor="prediction" style={{ display: 'block', fontWeight: 700, fontSize: 'var(--font-size-sm)', marginBottom: 6 }}>
                    ✍️ Your prediction (write or say it first):
                  </label>
                  <textarea
                    id="prediction"
                    value={prediction}
                    onChange={(e) => setPrediction(e.target.value)}
                    rows={3}
                    placeholder="What gets printed? Why?"
                    style={{
                      width: '100%',
                      border: '2px solid var(--color-border-dark)',
                      borderRadius: 'var(--radius-input)',
                      padding: '10px',
                      fontFamily: 'inherit',
                      fontSize: 'var(--font-size-sm)',
                      background: 'var(--color-surface-white)',
                      color: 'var(--color-text-primary)',
                      marginBottom: 'var(--space-3)',
                      resize: 'vertical',
                    }}
                  />
                  <button className="comic-btn comic-btn--primary" onClick={reveal} disabled={prediction.trim().length === 0} style={{ minHeight: 44 }} title={prediction.trim() ? undefined : 'Write a prediction first'}>
                    ▶ Reveal actual output
                  </button>
                </>
              ) : (
                <>
                  <div
                    style={{
                      background: 'var(--tint-green)',
                      border: '2px solid var(--color-border-dark)',
                      borderRadius: 'var(--radius-md)',
                      padding: 'var(--space-3)',
                      marginBottom: 'var(--space-3)',
                    }}
                  >
                    <strong style={{ display: 'block', marginBottom: 6 }}>🖥 Actual output:</strong>
                    <pre style={{ margin: 0, fontFamily: 'var(--font-family-mono)', fontSize: 13.5, whiteSpace: 'pre-wrap' }}>{openDrill.output}</pre>
                  </div>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700, lineHeight: 1.55, color: 'var(--color-text-primary)' }}>
                    💡 <strong>Why:</strong> {openDrill.why}
                  </p>
                </>
              )}
            </div>
          </div>
        </ScrollReveal>
      ) : (
        /* Drill list */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', marginTop: 'var(--space-4)' }}>
          {SANDBOX_DRILLS.map((drill) => {
            const done = explained.has(drill.id);
            return (
              <ScrollReveal key={drill.id}>
                <button
                  onClick={() => open(drill)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    background: done ? 'var(--color-surface-muted)' : 'var(--color-surface-panel)',
                    border: '3px solid var(--color-border-dark)',
                    boxShadow: done ? 'none' : 'var(--shadow-sm)',
                    borderRadius: 'var(--radius-md)',
                    padding: 'var(--space-3) var(--space-4)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    color: 'var(--color-text-primary)',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translate(-2px, -2px)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; }}
                >
                  <span style={{ fontSize: 18 }}>{done ? '✅' : '▶'}</span>
                  <span style={{ flex: 1 }}>
                    <strong style={{ display: 'block', fontSize: 'var(--font-size-sm)' }}>{drill.title}</strong>
                    <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
                      {getJavaTopic(drill.topicId)?.title ?? drill.topicId}
                    </span>
                  </span>
                  {!done && <span className="comic-badge comic-badge--yellow">predict</span>}
                </button>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      {/* Cross-link */}
      <ScrollReveal>
        <p style={{ textAlign: 'center', marginTop: 'var(--space-5)', fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>
          Got one wrong?{' '}
          <Link href="/java-roadmap" style={{ color: 'var(--color-accent-blue)' }}>
            Revise that topic on the roadmap →
          </Link>
        </p>
      </ScrollReveal>
    </div>
  );
}
