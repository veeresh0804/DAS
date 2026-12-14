'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import {
  fetchStudySessions,
  createStudySession,
  deleteStudySession,
  todayStr,
} from '@/lib/db/java';
import type { StudySessionRecord } from '@/lib/db/java';
import { JAVA_ROADMAP_TOPICS, getJavaTopic } from '@/lib/curriculum/javaRoadmap';
import { detectBurnoutRisk } from '@/lib/analytics/javaOS';
import ScrollReveal from '@/components/ui/ScrollReveal';
import ConfidenceStars from '@/components/javaOS/ConfidenceStars';

function daysAgoStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function StudySessionsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [sessions, setSessions] = useState<StudySessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // form state
  const [sessionDate, setSessionDate] = useState(todayStr());
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [target, setTarget] = useState('');
  const [theoryDone, setTheoryDone] = useState(false);
  const [codingDone, setCodingDone] = useState(false);
  const [problemsSolved, setProblemsSolved] = useState('');
  const [interviewQuestions, setInterviewQuestions] = useState('');
  const [hours, setHours] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [notes, setNotes] = useState('');
  const [mainMistake, setMainMistake] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    fetchStudySessions(user.id)
      .then(setSessions)
      .finally(() => setLoading(false));
  }, [user?.id]);

  const weekStats = useMemo(() => {
    const cutoff = daysAgoStr(6);
    const recent = sessions.filter((s) => s.sessionDate >= cutoff);
    return {
      hours: Math.round(recent.reduce((s, x) => s + x.hours, 0) * 10) / 10,
      problems: recent.reduce((s, x) => s + x.problemsSolved, 0),
      interviewQs: recent.reduce((s, x) => s + x.interviewQuestions, 0),
      days: new Set(recent.filter((x) => x.hours > 0).map((x) => x.sessionDate)).size,
    };
  }, [sessions]);

  const burnout = detectBurnoutRisk(sessions);

  const toggleTopic = (id: string) => {
    setSelectedTopics((cur) => (cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id]));
  };

  const submit = async () => {
    if (!user?.id || saving) return;
    if (hours === '' && problemsSolved === '' && !theoryDone && !codingDone) {
      addToast('Log at least something: hours, checkboxes or problem count', 'error');
      return;
    }
    setSaving(true);
    try {
      const record = await createStudySession(user.id, {
        sessionDate,
        topics: selectedTopics,
        target: target.trim() || undefined,
        theoryDone,
        codingDone,
        problemsSolved: Number(problemsSolved || 0),
        interviewQuestions: Number(interviewQuestions || 0),
        hours: Math.min(24, Math.max(0, Number(hours || 0))),
        confidence,
        notes: notes.trim() || undefined,
        mainMistake: mainMistake.trim() || undefined,
      });
      setSessions([record, ...sessions]);
      addToast('Session logged — see you at revision time', 'success');
      // reset form but keep the date
      setSelectedTopics([]);
      setTarget('');
      setTheoryDone(false);
      setCodingDone(false);
      setProblemsSolved('');
      setInterviewQuestions('');
      setHours('');
      setConfidence(0);
      setNotes('');
      setMainMistake('');
    } catch {
      addToast('Failed to save session', 'error');
    } finally {
      setSaving(false);
    }
  };

  const removeSession = async (id: string) => {
    if (!user?.id) return;
    const prev = sessions;
    setSessions(sessions.filter((s) => s.id !== id));
    try {
      await deleteStudySession(user.id, id);
      addToast('Session removed', 'success');
    } catch {
      setSessions(prev);
      addToast('Failed to remove session', 'error');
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

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to log study sessions.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      <ScrollReveal>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
              Daily Study Sessions
            </h1>
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
              Track practice, not just watching. Streaks require real study.
            </p>
          </div>
          <Link href="/plan" className="comic-btn comic-btn--yellow" style={{ minHeight: 44 }}>
            🤖 Tomorrow&apos;s Plan →
          </Link>
        </div>
      </ScrollReveal>

      {/* Weekly stats */}
      <ScrollReveal>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', margin: 'var(--space-4) 0 var(--space-5)' }}>
          <span className="comic-badge comic-badge--streak">🔥 {weekStats.days}/7 active days</span>
          <span className="comic-badge comic-badge--xp">⏱ {weekStats.hours}h this week</span>
          <span className="comic-badge comic-badge--solved">✅ {weekStats.problems} problems</span>
          <span className="comic-badge comic-badge--blue">🎤 {weekStats.interviewQs} interview Qs</span>
        </div>
      </ScrollReveal>

      {/* Burnout / overload detection */}
      {burnout.level !== 'none' && (
        <ScrollReveal>
          <div
            role="status"
            style={{
              background: burnout.level === 'overload' ? 'var(--tint-red)' : 'var(--tint-yellow)',
              border: '3px solid var(--color-border-dark)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-sm)',
              padding: 'var(--space-3) var(--space-4)',
              marginBottom: 'var(--space-5)',
            }}
          >
            <strong style={{ fontSize: 'var(--font-size-sm)' }}>
              {burnout.level === 'overload' ? '🚨 Overload warning' : burnout.level === 'stall' ? '📉 Momentum drop' : '⚠️ Load watch'}
            </strong>
            <p style={{ margin: '4px 0 0', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-primary)' }}>
              {burnout.message}
            </p>
          </div>
        </ScrollReveal>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 'var(--space-4)', alignItems: 'start' }}>
        {/* Log form */}
        <ScrollReveal>
          <div className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
            <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>
              📝 Log a session
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
              <div>
                <label style={labelStyle}>Date</label>
                <input type="date" style={inputStyle} value={sessionDate} max={todayStr()} onChange={(e) => setSessionDate(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Hours studied</label>
                <input inputMode="decimal" style={inputStyle} value={hours} onChange={(e) => setHours(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="3.5" />
              </div>
            </div>

            <div style={{ marginBottom: 'var(--space-3)' }}>
              <label style={labelStyle}>Target for this session</label>
              <input style={inputStyle} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Understand HashMap, write examples, solve 8 problems" />
            </div>

            <div style={{ marginBottom: 'var(--space-3)' }}>
              <label style={labelStyle}>Topics ({selectedTopics.length} selected)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 130, overflowY: 'auto', padding: 4 }}>
                {JAVA_ROADMAP_TOPICS.map((t) => {
                  const on = selectedTopics.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTopic(t.id)}
                      style={{
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 700,
                        padding: '4px 8px',
                        borderRadius: 'var(--radius-pill)',
                        cursor: 'pointer',
                        background: on ? 'var(--color-accent-blue)' : 'var(--color-surface-white)',
                        color: on ? '#fff' : 'var(--color-text-primary)',
                        border: '2px solid var(--color-border-dark)',
                      }}
                    >
                      {on ? '✓ ' : ''}{t.title}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setTheoryDone(!theoryDone)}
                aria-pressed={theoryDone}
                className={theoryDone ? 'comic-btn comic-btn--green' : 'comic-btn comic-btn--ghost'}
                style={{ minHeight: 38 }}
              >
                {theoryDone ? '✅' : '⬜'} Theory complete
              </button>
              <button
                type="button"
                onClick={() => setCodingDone(!codingDone)}
                aria-pressed={codingDone}
                className={codingDone ? 'comic-btn comic-btn--green' : 'comic-btn comic-btn--ghost'}
                style={{ minHeight: 38 }}
              >
                {codingDone ? '✅' : '⬜'} Coding complete
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
              <div>
                <label style={labelStyle}>Problems solved</label>
                <input inputMode="numeric" style={inputStyle} value={problemsSolved} onChange={(e) => setProblemsSolved(e.target.value.replace(/[^0-9]/g, ''))} placeholder="7" />
              </div>
              <div>
                <label style={labelStyle}>Interview questions done</label>
                <input inputMode="numeric" style={inputStyle} value={interviewQuestions} onChange={(e) => setInterviewQuestions(e.target.value.replace(/[^0-9]/g, ''))} placeholder="5" />
              </div>
            </div>

            <div style={{ marginBottom: 'var(--space-3)' }}>
              <label style={labelStyle}>How confident do you feel about today&apos;s topic?</label>
              <ConfidenceStars value={confidence} onChange={setConfidence} />
            </div>

            <div style={{ marginBottom: 'var(--space-3)' }}>
              <label style={labelStyle}>Notes</label>
              <input style={inputStyle} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What clicked? What's still fuzzy?" />
            </div>

            <div style={{ marginBottom: 'var(--space-4)' }}>
              <label style={labelStyle}>Main mistake (goes to your mistake review)</label>
              <input style={inputStyle} value={mainMistake} onChange={(e) => setMainMistake(e.target.value)} placeholder='e.g. Confused equals() and hashCode()' />
            </div>

            <button className="comic-btn comic-btn--primary" onClick={submit} disabled={saving} style={{ width: '100%', minHeight: 46 }}>
              {saving ? 'Saving…' : 'Save session'}
            </button>
          </div>
        </ScrollReveal>

        {/* History */}
        <ScrollReveal>
          <div className="comic-card" style={{ background: 'var(--color-surface-panel)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-1)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-4)' }}>
            <h2 style={{ margin: '0 0 var(--space-3)', fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>
              📜 Recent sessions
            </h2>
            {loading ? (
              <p style={{ fontWeight: 700, color: 'var(--color-text-tertiary)' }}>Loading…</p>
            ) : sessions.length === 0 ? (
              <p style={{ color: 'var(--color-text-tertiary)', fontWeight: 700 }}>No sessions yet — log your first one.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxHeight: 640, overflowY: 'auto', paddingRight: 4 }}>
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    style={{
                      border: '2px solid var(--color-border-muted)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-surface-muted)',
                      padding: '10px var(--space-3)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <strong style={{ fontSize: 'var(--font-size-sm)' }}>{s.sessionDate}</strong>
                      <span className="comic-badge comic-badge--xp">{s.hours}h</span>
                      {s.problemsSolved > 0 && <span className="comic-badge comic-badge--solved">✅ {s.problemsSolved}</span>}
                      {s.interviewQuestions > 0 && <span className="comic-badge comic-badge--blue">🎤 {s.interviewQuestions}</span>}
                      {s.theoryDone && <span title="Theory complete">📖</span>}
                      {s.codingDone && <span title="Coding complete">💻</span>}
                      <button
                        onClick={() => removeSession(s.id)}
                        aria-label="Delete session"
                        title="Delete session"
                        style={{
                          marginLeft: 'auto',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          lineHeight: 0,
                          padding: 4,
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                    {s.topics.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 4 }}>
                        {s.topics.map((tid) => (
                          <span key={tid} className="comic-badge" style={{ fontSize: 'var(--font-size-xs)' }}>
                            {getJavaTopic(tid)?.title ?? tid}
                          </span>
                        ))}
                      </div>
                    )}
                    {s.mainMistake && (
                      <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-danger)' }}>
                        ⚠️ {s.mainMistake}
                      </p>
                    )}
                    {!s.mainMistake && s.notes && (
                      <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>{s.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
