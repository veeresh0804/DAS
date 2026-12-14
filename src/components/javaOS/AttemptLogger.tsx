'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import { logPracticeAttempt, todayStr } from '@/lib/db/java';
import type { PracticeAttemptRecord } from '@/lib/db/java';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const;

interface AttemptLoggerProps {
  topicId?: string;
  dsaPattern?: string;
  onLogged: (record: PracticeAttemptRecord) => void;
}

export default function AttemptLogger({ topicId, dsaPattern, onLogged }: AttemptLoggerProps) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [problemTitle, setProblemTitle] = useState('');
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('Easy');
  const [minutes, setMinutes] = useState('');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solutionViewed, setSolutionViewed] = useState(false);
  const [solved, setSolved] = useState(true);
  const [retrySolved, setRetrySolved] = useState<'unknown' | 'yes' | 'no'>('unknown');
  const [notes, setNotes] = useState('');

  if (!user) return null;

  const reset = () => {
    setProblemTitle('');
    setMinutes('');
    setHintsUsed(0);
    setSolutionViewed(false);
    setSolved(true);
    setRetrySolved('unknown');
    setNotes('');
  };

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const record = await logPracticeAttempt(user.id, {
        attemptDate: todayStr(),
        topicId,
        dsaPattern,
        difficulty,
        problemTitle: problemTitle.trim() || undefined,
        firstAttemptMin: minutes ? Number(minutes) : undefined,
        hintsUsed,
        solutionViewed,
        solved,
        retrySolved: solved ? null : retrySolved === 'yes' ? true : retrySolved === 'no' ? false : null,
        notes: notes.trim() || undefined,
      });
      onLogged(record);
      addToast('Attempt logged', 'success');
      reset();
      setOpen(false);
    } catch {
      addToast('Failed to log attempt', 'error');
    } finally {
      setSaving(false);
    }
  };

  const labelStyle = { fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 4 } as const;
  const inputStyle = {
    width: '100%',
    padding: '8px 10px',
    border: '2px solid var(--color-border-dark)',
    borderRadius: 'var(--radius-input)',
    background: 'var(--color-surface-white)',
    fontSize: 'var(--font-size-sm)',
    fontFamily: 'inherit',
    color: 'var(--color-text-primary)',
  } as const;

  if (!open) {
    return (
      <button
        type="button"
        className="comic-btn comic-btn--ghost"
        onClick={() => setOpen(true)}
        style={{ fontSize: 'var(--font-size-xs)' }}
      >
        + Log practice attempt
      </button>
    );
  }

  return (
    <div
      style={{
        background: 'var(--color-surface-muted)',
        border: '2px solid var(--color-border-dark)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--space-3)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 'var(--space-3)',
      }}
    >
      <div style={{ gridColumn: '1 / -1' }}>
        <label style={labelStyle}>Problem title (optional)</label>
        <input style={inputStyle} value={problemTitle} onChange={(e) => setProblemTitle(e.target.value)} placeholder="e.g. Two Sum" />
      </div>

      <div>
        <label style={labelStyle}>Difficulty</label>
        <select style={inputStyle} value={difficulty} onChange={(e) => setDifficulty(e.target.value as (typeof DIFFICULTIES)[number])}>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      <div>
        <label style={labelStyle}>First attempt (min)</label>
        <input style={inputStyle} inputMode="decimal" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="18" />
      </div>

      <div>
        <label style={labelStyle}>Hints used</label>
        <select style={inputStyle} value={hintsUsed} onChange={(e) => setHintsUsed(Number(e.target.value))}>
          {[0, 1, 2, 3].map((n) => (
            <option key={n} value={n}>{n === 3 ? '3+' : n}</option>
          ))}
        </select>
      </div>

      <div>
        <label style={labelStyle}>Outcome</label>
        <select style={inputStyle} value={solved ? 'yes' : 'no'} onChange={(e) => setSolved(e.target.value === 'yes')}>
          <option value="yes">Solved independently</option>
          <option value="no">Could not solve</option>
        </select>
      </div>

      {!solved && (
        <div>
          <label style={labelStyle}>Second attempt after hint/study?</label>
          <select style={inputStyle} value={retrySolved} onChange={(e) => setRetrySolved(e.target.value as typeof retrySolved)}>
            <option value="unknown">Not tried yet</option>
            <option value="yes">Solved on retry</option>
            <option value="no">Still stuck</option>
          </select>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={() => setSolutionViewed(!solutionViewed)}
          aria-pressed={solutionViewed}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: solutionViewed ? 'var(--tint-red)' : 'var(--color-surface-white)',
            border: '2px solid var(--color-border-dark)',
            borderRadius: 'var(--radius-input)',
            padding: '7px 10px',
            cursor: 'pointer',
            fontSize: 'var(--font-size-xs)',
            fontWeight: 700,
            color: 'var(--color-text-primary)',
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: 4,
              border: '2px solid var(--color-border-dark)',
              background: solutionViewed ? 'var(--color-danger)' : 'var(--color-surface-white)',
              flexShrink: 0,
            }}
          />
          Viewed solution
        </button>
      </div>

      <div style={{ gridColumn: '1 / -1' }}>
        <label style={labelStyle}>Notes / key insight / mistake (optional)</label>
        <input style={inputStyle} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What tripped you up?" />
      </div>

      <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
        <button type="button" className="comic-btn comic-btn--ghost" onClick={() => setOpen(false)} disabled={saving}>
          Cancel
        </button>
        <button type="button" className="comic-btn comic-btn--primary" onClick={submit} disabled={saving}>
          {saving ? 'Saving…' : 'Log attempt'}
        </button>
      </div>
    </div>
  );
}
