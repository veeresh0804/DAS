'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToast } from '@/components/ui/Toast';
import {
  fetchJavaTopicProgress,
  fetchRevisions,
  fetchPracticeAttempts,
  updateJavaTopic,
  todayStr,
} from '@/lib/db/java';
import type { JavaTopicProgressRecord, RevisionRecord, PracticeAttemptRecord } from '@/lib/db/java';
import {
  JAVA_ROADMAP_TOPICS,
  MODULE_ORDER,
  JAVA_STATUSES,
  STATUS_META,
  CONFIDENCE_LABELS,
  TOPIC_CHECKLIST,
  getPrerequisites,
  getJavaTopic,
  isPrereqMet,
} from '@/lib/curriculum/javaRoadmap';
import type { JavaStatus } from '@/lib/curriculum/javaRoadmap';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';
import ConfidenceStars from '@/components/javaOS/ConfidenceStars';
import AttemptLogger from '@/components/javaOS/AttemptLogger';

type FilterMode = 'all' | 'active' | 'planned' | 'ready';

const FILTERS: { key: FilterMode; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'planned', label: 'Not started' },
  { key: 'ready', label: 'Interview Ready+' },
];

const PRIORITY_COLOR: Record<string, string> = {
  High: 'var(--color-danger)',
  Medium: 'var(--color-accent-yellow)',
  Low: 'var(--color-text-tertiary)',
};

function statusRank(status: string): number {
  return Math.max(0, JAVA_STATUSES.indexOf(status as JavaStatus));
}

export default function JavaRoadmapPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [progress, setProgress] = useState<Record<string, JavaTopicProgressRecord>>({});
  const [revisions, setRevisions] = useState<RevisionRecord[]>([]);
  const [attempts, setAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState('');
  const [hoursDraft, setHoursDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    Promise.all([
      fetchJavaTopicProgress(user.id),
      fetchRevisions(user.id),
      fetchPracticeAttempts(user.id),
    ])
      .then(([p, r, a]) => {
        setProgress(p);
        setRevisions(r);
        setAttempts(a);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  const today = todayStr();
  const dueRevisions = revisions.filter((r) => !r.completedAt && r.scheduledFor <= today);

  const nextRevisionFor = useMemo(() => {
    const map: Record<string, RevisionRecord> = {};
    for (const r of revisions) {
      if (r.completedAt) continue;
      if (!map[r.topicId] || r.scheduledFor < map[r.topicId].scheduledFor) map[r.topicId] = r;
    }
    return map;
  }, [revisions]);

  const accuracyByTopicId = useMemo(() => {
    const map: Record<string, { pct: number; total: number }> = {};
    for (const a of attempts) {
      if (!a.topicId) continue;
      if (!map[a.topicId]) map[a.topicId] = { pct: 0, total: 0 };
      map[a.topicId].total += 1;
    }
    for (const id of Object.keys(map)) {
      const solved = attempts.filter((a) => a.topicId === id && a.solved && !a.solutionViewed).length;
      map[id].pct = Math.round((solved / map[id].total) * 100);
    }
    return map;
  }, [attempts]);

  const handleUpdate = async (
    topicId: string,
    updates: Partial<Pick<JavaTopicProgressRecord, 'status' | 'confidence' | 'actualHours' | 'checklist'>>
  ) => {
    if (!user?.id) return;
    const prevProgress = progress;
    const current = progress[topicId] ?? {
      topicId,
      status: 'planned' as JavaStatus,
      confidence: 0,
      actualHours: 0,
      checklist: [],
      startedAt: null,
    };
    const optimistic = { ...current, ...updates };
    setProgress({ ...progress, [topicId]: optimistic });
    setBusy(topicId);
    try {
      const next = await updateJavaTopic(user.id, topicId, updates);
      setProgress((cur) => ({ ...cur, [topicId]: next }));
      if (updates.status === 'mastered') addToast('Topic mastered! 🏆', 'success');
      else if (updates.status === 'interview_ready') addToast('Interview ready 🎤 Revisions will keep you sharp', 'success');
    } catch {
      setProgress(prevProgress);
      addToast('Failed to save progress', 'error');
    } finally {
      setBusy(null);
    }
  };

  const toggleChecklistItem = (topicId: string, itemKey: string, done: boolean) => {
    const rec = progress[topicId];
    const checklist = new Set(rec?.checklist ?? []);
    if (done) checklist.add(itemKey);
    else checklist.delete(itemKey);
    handleUpdate(topicId, { checklist: [...checklist] });
  };

  const commitHours = (topicId: string) => {
    const draft = hoursDraft[topicId];
    if (draft == null) return;
    const value = Number(draft);
    if (!Number.isNaN(value) && value >= 0 && draft !== '') {
      handleUpdate(topicId, { actualHours: Math.round(Math.min(999.9, value) * 10) / 10 });
    }
    const rest = { ...hoursDraft };
    delete rest[topicId];
    setHoursDraft(rest);
  };

  const matchesFilter = (topicId: string, status: string): boolean => {
    if (filter === 'active') return status !== 'planned';
    if (filter === 'planned') return status === 'planned';
    if (filter === 'ready') return statusRank(status) >= statusRank('interview_ready');
    return true;
  };

  const searchLower = search.trim().toLowerCase();
  const visibleByModule = MODULE_ORDER.map((module) => ({
    module,
    topics: JAVA_ROADMAP_TOPICS.filter((t) => {
      if (t.module !== module) return false;
      const status = progress[t.id]?.status ?? 'planned';
      if (!matchesFilter(t.id, status)) return false;
      if (!searchLower) return true;
      return (
        t.title.toLowerCase().includes(searchLower) ||
        t.subtopics.some((s) => s.toLowerCase().includes(searchLower))
      );
    }),
  })).filter((g) => g.topics.length > 0);

  const totalTopics = JAVA_ROADMAP_TOPICS.length;
  const masteredCount = JAVA_ROADMAP_TOPICS.filter(
    (t) => (progress[t.id]?.status ?? 'planned') === 'mastered'
  ).length;
  const interviewReadyCount = JAVA_ROADMAP_TOPICS.filter((t) =>
    ['interview_ready', 'mastered'].includes(progress[t.id]?.status ?? 'planned')
  ).length;
  const activeCount = JAVA_ROADMAP_TOPICS.filter(
    (t) => statusRank(progress[t.id]?.status ?? 'planned') > 0 && (progress[t.id]?.status !== 'mastered')
  ).length;

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to view your Java roadmap.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      {/* Header */}
      <ScrollReveal>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
              Java Roadmap
            </h1>
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
              Learn → Implement → Break → Fix → Practice → Revise → Explain
            </p>
          </div>
          <Link href="/readiness" className="comic-btn comic-btn--yellow" style={{ minHeight: 44 }}>
            🎯 Readiness Score →
          </Link>
        </div>
      </ScrollReveal>

      {/* Summary chips */}
      <ScrollReveal>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginBottom: 'var(--space-4)' }}>
          <span className="comic-badge comic-badge--solved">✅ {masteredCount}/{totalTopics} mastered</span>
          <span className="comic-badge comic-badge--xp">🎤 {interviewReadyCount} interview ready</span>
          <span className="comic-badge comic-badge--streak">🔥 {activeCount} active</span>
          <span className="comic-badge">{dueRevisions.length} revisions due</span>
        </div>
      </ScrollReveal>

      {/* Revision banner */}
      {dueRevisions.length > 0 && (
        <ScrollReveal>
          <Link
            href="/revision"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              background: 'var(--tint-red)',
              border: '3px solid var(--color-border-dark)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-sm)',
              padding: 'var(--space-3) var(--space-4)',
              marginBottom: 'var(--space-4)',
              textDecoration: 'none',
              color: 'var(--color-text-primary)',
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            <strong style={{ fontSize: 'var(--font-size-md)' }}>
              {dueRevisions.length} revision{dueRevisions.length > 1 ? 's' : ''} due — active recall beats rereading.
            </strong>
            <span style={{ marginLeft: 'auto', fontWeight: 700 }}>Open →</span>
          </Link>
        </ScrollReveal>
      )}

      {/* Filters */}
      <ScrollReveal>
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={filter === f.key ? 'comic-btn comic-btn--primary' : 'comic-btn comic-btn--ghost'}
              style={{ minHeight: 38, fontSize: 'var(--font-size-sm)' }}
            >
              {f.label}
            </button>
          ))}
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics…"
            aria-label="Search topics"
            style={{
              flex: 1,
              minWidth: 180,
              maxWidth: 280,
              padding: '8px 12px',
              border: '2px solid var(--color-border-dark)',
              borderRadius: 'var(--radius-input)',
              background: 'var(--color-surface-white)',
              fontSize: 'var(--font-size-sm)',
              color: 'var(--color-text-primary)',
            }}
          />
        </div>
      </ScrollReveal>

      {/* Topic modules */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-3)' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} height={140} />
          ))}
        </div>
      ) : visibleByModule.length === 0 ? (
        <div className="comic-card" style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
          <p style={{ fontWeight: 700 }}>No topics match this filter.</p>
        </div>
      ) : (
        visibleByModule.map(({ module, topics }) => (
          <ScrollReveal key={module}>
            <section style={{ marginBottom: 'var(--space-6)' }}>
              <h2 style={{
                fontSize: 'var(--font-size-lg)',
                fontWeight: 700,
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                margin: '0 0 var(--space-3)',
                paddingBottom: 'var(--space-2)',
                borderBottom: '2px solid var(--color-border-muted)',
              }}>
                {module}
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 'var(--space-3)' }}>
                {topics.map((topic) => {
                  const rec = progress[topic.id];
                  const status = rec?.status ?? 'planned';
                  const meta = STATUS_META[status];
                  const confidence = rec?.confidence ?? 0;
                  const isOpen = expanded === topic.id;
                  const acc = accuracyByTopicId[topic.id];
                  const nextRev = nextRevisionFor[topic.id];
                  const prereqs = getPrerequisites(topic.id);
                  const unmetPrereqs = prereqs.filter((p) => !isPrereqMet(p, progress));

                  return (
                    <div
                      key={topic.id}
                      className="comic-card"
                      style={{
                        background: 'var(--color-surface-panel)',
                        border: '3px solid var(--color-border-dark)',
                        boxShadow: 'var(--shadow-1)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      {/* Card head */}
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : topic.id)}
                        aria-expanded={isOpen}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          background: 'none',
                          border: 'none',
                          padding: 'var(--space-3)',
                          cursor: 'pointer',
                          color: 'inherit',
                          fontFamily: 'inherit',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = 'translate(-1px, -1px)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 6 }}>
                          <span
                            style={{
                              fontSize: 'var(--font-size-xs)',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: 'var(--radius-pill)',
                              background: meta.color,
                              color: '#fff',
                              border: '2px solid var(--color-border-dark)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {meta.emoji} {meta.label}
                          </span>
                          <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: PRIORITY_COLOR[topic.priority] }}>
                            {topic.priority}
                          </span>
                          <span style={{ marginLeft: 'auto', transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform var(--motion-fast) var(--ease-out)', lineHeight: 0 }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-secondary)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <polyline points="6 9 12 15 18 9" />
                            </svg>
                          </span>
                        </div>

                        <div style={{ fontSize: 'var(--font-size-md)', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 6 }}>
                          {topic.title}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>
                          <span className={`comic-badge comic-badge--${topic.difficulty.toLowerCase()}`}>{topic.difficulty}</span>
                          <span>~{topic.estimatedHours}h est</span>
                          {(rec?.actualHours ?? 0) > 0 && <span>· {rec!.actualHours}h spent</span>}
                          {acc && acc.total >= 4 && (
                            <span style={{ color: acc.pct >= 85 ? 'var(--color-success)' : acc.pct >= 65 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
                              · {acc.pct}% accuracy ({acc.total})
                            </span>
                          )}
                          {nextRev && (
                            <span style={{ color: nextRev.scheduledFor <= today ? 'var(--color-danger)' : 'var(--color-info)' }}>
                              · 🔁 {nextRev.scheduledFor <= today ? 'revision due' : `rev ${nextRev.scheduledFor}`}
                            </span>
                          )}
                        </div>

                        <div style={{ marginTop: 8 }}>
                          <ConfidenceStars value={confidence} size={14} />
                        </div>
                      </button>

                      {/* Expanded panel */}
                      {isOpen && (
                        <div style={{ borderTop: '2px dashed var(--color-border-muted)', padding: 'var(--space-3)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                          {/* Prerequisites */}
                          {prereqs.length > 0 && (
                            <div>
                              <p style={{ margin: '0 0 6px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                                Prerequisites
                              </p>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                {prereqs.map((pid) => {
                                  const met = isPrereqMet(pid, progress);
                                  return (
                                    <span
                                      key={pid}
                                      title={getJavaTopic(pid)?.title}
                                      className="comic-badge"
                                      style={{ borderColor: met ? 'var(--color-success)' : 'var(--color-danger)', color: met ? 'var(--color-success)' : 'var(--color-danger)' }}
                                    >
                                      {met ? '✓' : '✗'} {getJavaTopic(pid)?.title ?? pid}
                                    </span>
                                  );
                                })}
                              </div>
                              {unmetPrereqs.length > 0 && statusRank(status) > statusRank('learning') && (
                                <p style={{ margin: '6px 0 0', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-warning)' }}>
                                  ⚠️ Review {unmetPrereqs.map((p) => getJavaTopic(p)?.title).join(', ')} before going deeper here.
                                </p>
                              )}
                            </div>
                          )}

                          {/* Status workflow */}
                          <div>
                            <p style={{ margin: '0 0 6px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                              Status workflow
                            </p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {JAVA_STATUSES.map((s) => {
                                const sm = STATUS_META[s];
                                const active = status === s;
                                return (
                                  <button
                                    key={s}
                                    disabled={busy === topic.id}
                                    onClick={() => handleUpdate(topic.id, { status: s })}
                                    style={{
                                      fontSize: 'var(--font-size-xs)',
                                      fontWeight: 700,
                                      padding: '5px 10px',
                                      borderRadius: 'var(--radius-pill)',
                                      cursor: busy === topic.id ? 'wait' : 'pointer',
                                      background: active ? sm.color : 'var(--color-surface-white)',
                                      color: active ? '#fff' : 'var(--color-text-primary)',
                                      border: '2px solid var(--color-border-dark)',
                                      boxShadow: active ? 'var(--shadow-inset)' : 'none',
                                      opacity: busy === topic.id ? 0.6 : 1,
                                    }}
                                  >
                                    {sm.emoji} {sm.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Confidence */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                            <div>
                              <p style={{ margin: '0 0 4px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                                Self confidence
                              </p>
                              <ConfidenceStars value={confidence} onChange={(v) => handleUpdate(topic.id, { confidence: v })} disabled={busy === topic.id} />
                            </div>
                            <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', fontStyle: 'italic' }}>
                              {CONFIDENCE_LABELS[confidence]}
                            </span>
                          </div>

                          {/* Hours + subtopics row */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-3)' }}>
                            <div>
                              <p style={{ margin: '0 0 4px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                                Actual hours (est ~{topic.estimatedHours}h)
                              </p>
                              <input
                                inputMode="decimal"
                                value={hoursDraft[topic.id] ?? (rec?.actualHours ? String(rec.actualHours) : '')}
                                onChange={(e) => setHoursDraft({ ...hoursDraft, [topic.id]: e.target.value.replace(/[^0-9.]/g, '') })}
                                onBlur={() => commitHours(topic.id)}
                                onKeyDown={(e) => { if (e.key === 'Enter') commitHours(topic.id); }}
                                placeholder="0"
                                aria-label={`Actual hours for ${topic.title}`}
                                style={{
                                  width: 90,
                                  padding: '7px 10px',
                                  border: '2px solid var(--color-border-dark)',
                                  borderRadius: 'var(--radius-input)',
                                  background: 'var(--color-surface-white)',
                                  fontSize: 'var(--font-size-sm)',
                                  color: 'var(--color-text-primary)',
                                }}
                              />
                            </div>
                            <div>
                              <p style={{ margin: '0 0 4px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                                Subtopics
                              </p>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {topic.subtopics.map((s) => (
                                  <span key={s} className="comic-badge" style={{ fontSize: 'var(--font-size-xs)' }}>{s}</span>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Completion checklist */}
                          <div>
                            <p style={{ margin: '0 0 6px', fontSize: 'var(--font-size-xs)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>
                              Completion criteria ({rec?.checklist?.length ?? 0}/{TOPIC_CHECKLIST.length})
                            </p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 4 }}>
                              {TOPIC_CHECKLIST.map((item) => {
                                const checked = rec?.checklist?.includes(item.key) ?? false;
                                return (
                                  <label
                                    key={item.key}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 8,
                                      fontSize: 'var(--font-size-xs)',
                                      fontWeight: 700,
                                      color: checked ? 'var(--color-success)' : 'var(--color-text-primary)',
                                      cursor: 'pointer',
                                      userSelect: 'none',
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      disabled={busy === topic.id}
                                      onChange={(e) => toggleChecklistItem(topic.id, item.key, e.target.checked)}
                                      style={{ width: 16, height: 16, accentColor: 'var(--color-success)', cursor: 'pointer' }}
                                    />
                                    <span style={checked ? { textDecoration: 'line-through' } : undefined}>{item.label}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          {/* Attempt logging */}
                          <AttemptLogger
                            topicId={topic.id}
                            onLogged={(record) => setAttempts([record, ...attempts])}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </ScrollReveal>
        ))
      )}
    </div>
  );
}
