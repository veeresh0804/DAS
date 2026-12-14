'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { getLearnedTopics } from '@/lib/db';
import { CURRICULUM_TOPICS } from '@/lib/types';
import type { SortedProblem } from '@/lib/types';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

interface ProblemProgress {
  status: string;
  verification: string;
  submissionUrl?: string;
  solvedAt?: string;
}

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'] as const;
const IMPORTANCES = ['All', 'Core', 'Practice', 'Optional'] as const;
const ROW_HEIGHT = 48;

function getDifficultyColor(d: string): string {
  if (d === 'Easy') return 'var(--color-easy)';
  if (d === 'Medium') return 'var(--color-medium)';
  return 'var(--color-hard)';
}

function getImportanceColor(i: string): string {
  if (i === 'Core') return 'var(--color-success)';
  if (i === 'Practice') return 'var(--color-accent-yellow)';
  return 'var(--color-border-muted)';
}

import { isProblemUnlocked } from '@/lib/curriculum/learning';

export default function SortedProblemsPage() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [allProblems, setAllProblems] = useState<SortedProblem[]>([]);
  const [learnedTopics, setLearnedTopics] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<Record<string, ProblemProgress>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [importance, setImportance] = useState('All');
  const [hideLocked, setHideLocked] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [visibleSections, setVisibleSections] = useState<Set<number>>(new Set([1, 2, 3]));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState<string | null>(null);

  const sectionRefs = useRef<Map<number, HTMLElement>>(new Map());
  const listRef = useRef<HTMLDivElement>(null);

  // Load all problems
  useEffect(() => {
    fetch('/api/problems/sorted?all=1')
      .then(res => { if (!res.ok) throw new Error('Could not load problems'); return res.json(); })
      .then(data => {
        if (data?.problems) {
          setAllProblems(data.problems);
        } else setAllProblems([]);
        setLoading(false);
      })
      .catch(() => {
        setError('Could not load problems. Please refresh to try again.');
        setAllProblems([]);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setProgress({});
    setLearnedTopics(new Set());
    Promise.all([getLearnedTopics(userId), fetch('/api/leetcode/progress?userId=' + userId).then(async res => {
      if (!res.ok) throw new Error('Could not load progress');
      return res.json();
    })]).then(([topics, json]) => {
      if (!cancelled) { setLearnedTopics(new Set(topics)); setProgress(json.progress ?? {}); }
    }).catch(() => { if (!cancelled) setError('Could not load topics or progress. Please refresh to try again.'); });
    return () => { cancelled = true; };
  }, [userId]);

  // Group problems by curriculum topic
  const grouped = useMemo(() => {
    const map = new Map<string, SortedProblem[]>();
    for (const p of allProblems) {
      const existing = map.get(p.curriculumTopic);
      if (existing) existing.push(p);
      else map.set(p.curriculumTopic, [p]);
    }
    return map;
  }, [allProblems]);

  // Active topics (in order, excluding Uncategorized)
  const activeTopics = useMemo(() => {
    return CURRICULUM_TOPICS.filter((t) => grouped.has(t));
  }, [grouped]);

  // Topic position map for section headers
  const topicPositionMap = useMemo(() => {
    const map = new Map<string, number>();
    CURRICULUM_TOPICS.forEach((t, i) => map.set(t, i + 1));
    return map;
  }, []);

  // Filtered problems within each topic using isProblemUnlocked
  const filteredGrouped = useMemo(() => {
    const result = new Map<string, SortedProblem[]>();
    for (const topic of activeTopics) {
      const problems = grouped.get(topic) ?? [];
      const filtered = problems.filter((p) => {
        if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
        if (importance !== 'All' && p.importance !== importance) return false;
        if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false;

        // Use single source of truth unlock function
        const unlocked = isProblemUnlocked(p, learnedTopics);
        if (hideLocked && !unlocked) return false;

        return true;
      });
      if (filtered.length > 0) result.set(topic, filtered);
    }
    return result;
  }, [grouped, activeTopics, learnedTopics, difficulty, importance, search, hideLocked]);

  useEffect(() => {
    setVisibleSections(new Set());
    const observer = new IntersectionObserver(entries => {
      setVisibleSections(previous => {
        const next = new Set(previous);
        for (const entry of entries) {
          const pos = Number(entry.target.getAttribute('data-topic-pos'));
          if (entry.isIntersecting) next.add(pos); else next.delete(pos);
        }
        return next;
      });
    }, { rootMargin: '300px 0px' });
    sectionRefs.current.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [filteredGrouped]);

  // Stats - count based on isProblemUnlocked
  const stats = useMemo(() => {
    let unlocked = 0;
    let locked = 0;
    let solved = 0;
    for (const p of allProblems) {
      const isUnlocked = isProblemUnlocked(p, learnedTopics);
      if (isUnlocked) unlocked++;
      else locked++;
      if (progress[p.slug]?.status === 'solved') solved++;
    }
    return { unlocked, locked, total: unlocked + locked, solved };
  }, [allProblems, learnedTopics, progress]);

  const scrollToSection = useCallback((topic: string) => {
    const pos = topicPositionMap.get(topic);
    if (!pos) return;
    const el = sectionRefs.current.get(pos);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [topicPositionMap]);

  const handleToggle = useCallback(async (slug: string, currentStatus: string | undefined) => {
    if (saving || progress[slug]?.verification === 'verified') return;
    const previous = progress[slug];
    const status = currentStatus === 'solved' ? 'pending' : 'solved';
    const verification = status === 'solved' ? 'manual' : 'pending';
    setSaving(slug);
    setError('');
    setProgress(prev => ({...prev, [slug]: {...prev[slug], status, verification}}));
    try {
      const res = await fetch('/api/leetcode/progress', {method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({userId, problemSlug:slug, status, verification})});
      if (!res.ok) throw new Error('Could not save progress');
    } catch {
      setProgress(prev => { const next = {...prev}; if (previous) next[slug] = previous; else delete next[slug]; return next; });
      setError('Could not save progress. Please try again.');
    } finally { setSaving(null); }
  }, [userId, progress, saving]);

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to view problems.</p>
      </div>
    );
  }

  const topicSidebar = (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
        <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, margin: 0 }}>Topics</h2>
      </div>
      <Link href="/my-topics" style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-accent-primary)', textDecoration: 'none', display: 'inline-block', marginBottom: 'var(--space-3)' }}>
        ← Edit My Topics
      </Link>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {activeTopics.map((topic) => {
          const isLearned = learnedTopics.has(topic);
          const problems = grouped.get(topic) ?? [];
          return (
            <button
              key={topic}
              onClick={() => scrollToSection(topic)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: '6px var(--space-2)',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                transition: 'background var(--motion-instant)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-surface-muted)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: isLearned ? 'var(--color-easy)' : 'var(--color-border-muted)',
                flexShrink: 0,
              }} />
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {topic}
              </span>
              <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', flexShrink: 0 }}>
                {problems.length}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div>
      {error && <p role="alert" style={{color: 'var(--color-danger)'}}>{error}</p>}
      <ScrollReveal>
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, fontFamily: 'var(--font-family-display)' }}>
            All Problems
          </h1>
          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>
            <span style={{ color: 'var(--color-easy)' }}>{stats.unlocked} unlocked</span>
            <span style={{ color: 'var(--color-text-tertiary)' }}>·</span>
            <span style={{ color: 'var(--color-text-tertiary)' }}>{stats.locked} locked</span>
            <span style={{ color: 'var(--color-text-tertiary)' }}>·</span>
            <span style={{ color: 'var(--color-accent-green)' }}>✅ {stats.solved} solved</span>
          </div>
        </div>
      </ScrollReveal>

      {/* Filters */}
      <ScrollReveal>
        <div className="comic-card" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-4)', display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search problems..."
            aria-label="Search problems"
            style={{
              flex: '1 1 180px',
              height: 38,
              padding: '0 var(--space-3)',
              borderRadius: 'var(--radius-pill)',
              border: '2px solid var(--color-border-dark)',
              background: 'var(--color-surface-white)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 700,
              fontFamily: 'var(--font-family-primary)',
              outline: 'none',
            }}
          />
          <div style={{ display: 'flex', gap: 4 }}>
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={d === difficulty ? 'comic-btn comic-btn--primary' : 'comic-btn comic-btn--ghost'}
                style={{ minHeight: 34, padding: '0 var(--space-2)', fontSize: 'var(--font-size-xs)' }}
              >
                {d === 'All' ? 'All' : d}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            {IMPORTANCES.map((imp) => (
              <button
                key={imp}
                onClick={() => setImportance(imp)}
                className={imp === importance ? 'comic-btn comic-btn--primary' : 'comic-btn comic-btn--ghost'}
                style={{ minHeight: 34, padding: '0 var(--space-2)', fontSize: 'var(--font-size-xs)' }}
              >
                {imp === 'All' ? 'All' : imp}
              </button>
            ))}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            <input
              type="checkbox"
              checked={hideLocked}
              onChange={(e) => setHideLocked(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: 'var(--color-accent-primary)' }}
            />
            Hide locked
          </label>
        </div>
      </ScrollReveal>

      {/* Mobile filter toggle */}
      <div style={{ display: 'none' }} className="mobile-filter-toggle">
        <button
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          className="comic-btn comic-btn--ghost"
          style={{ width: '100%', marginBottom: 'var(--space-3)', fontSize: 'var(--font-size-sm)' }}
        >
          Filter by Topic {mobileFilterOpen ? '▲' : '▼'}
        </button>
        {mobileFilterOpen && (
          <div className="comic-card" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
            {topicSidebar}
          </div>
        )}
      </div>

      {/* Two-column layout */}
      <div style={{ display: 'flex', gap: 'var(--space-5)' }}>
        {/* Left sidebar - desktop */}
        <div style={{ width: 240, flexShrink: 0, position: 'sticky', top: 72, alignSelf: 'flex-start', maxHeight: 'calc(100vh - 80px)', overflowY: 'auto' }}
          className="desktop-only"
        >
          {topicSidebar}
        </div>

        {/* Right column - problem list */}
        <div style={{ flex: 1, minWidth: 0 }} ref={listRef}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {Array.from({ length: 10 }).map((_, i) => (
                <SkeletonCard key={i} height={ROW_HEIGHT} />
              ))}
            </div>
          ) : filteredGrouped.size === 0 ? (
            <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
              <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, margin: 0 }}>No problems found</p>
              <p style={{ color: 'var(--color-text-tertiary)', margin: 'var(--space-2) 0 0' }}>Try adjusting your filters.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
              {activeTopics.map((topic) => {
                const problems = filteredGrouped.get(topic);
                if (!problems) return null;
                const pos = topicPositionMap.get(topic) ?? 0;
                const allInTopic = grouped.get(topic) ?? [];
                const coreCount = allInTopic.filter((p) => p.importance === 'Core').length;
                const topicUnlocked = allInTopic.some(p => isProblemUnlocked(p, learnedTopics));

                const isSectionVisible = visibleSections.has(pos);
                const isNearViewport = visibleSections.has(pos - 1) || visibleSections.has(pos + 1);

                return (
                  <div key={topic} data-topic-pos={pos} ref={(el) => { if (el) sectionRefs.current.set(pos, el); else sectionRefs.current.delete(pos); }}>
                    {/* Topic section header - always rendered for sticky positioning */}
                    <div
                      style={{
                        position: 'sticky',
                        top: 56,
                        background: 'var(--color-surface-base)',
                        borderBottom: '3px solid var(--color-border-dark)',
                        zIndex: 10,
                        padding: 'var(--space-2) 0',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-3)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontFamily: 'var(--font-family-mono)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>
                        #{pos}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, flex: 1 }}>
                        {topic}
                      </span>
                      <span
                        className="comic-badge"
                        style={{
                          fontSize: 'var(--font-size-xs)',
                          padding: '2px 8px',
                          borderColor: topicUnlocked ? 'var(--color-easy)' : 'var(--color-border-muted)',
                          color: topicUnlocked ? 'var(--color-easy)' : 'var(--color-text-tertiary)',
                        }}
                      >
                        {topicUnlocked ? 'Unlocked' : 'Locked'}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)' }}>
                        {allInTopic.length} problems ({coreCount} Core)
                      </span>
                    </div>

                    {/* Problem rows - only render if section is visible or near viewport */}
                    {(isSectionVisible || isNearViewport) ? (
                      <div>
                        {problems.map((p) => {
                          const unlocked = isProblemUnlocked(p, learnedTopics);
                          const isLocked = !unlocked;
                          const prog = progress[p.slug];
                          const isVerified = prog?.verification === 'verified';
                          const isSolved = prog?.status === 'solved';
                          const missingPrereqs = p.prerequisites?.filter((prereq) => !learnedTopics.has(prereq)) ?? [];
                          return (
                            <div key={p.id}>
                            <div
                              role="link"
                              tabIndex={isLocked ? -1 : 0}
                              aria-disabled={isLocked}
                              aria-label={p.title + (isLocked ? '. Learn: ' + missingPrereqs.join(', ') : '. Open on LeetCode')}
                              title={isLocked ? 'Learn: ' + missingPrereqs.join(', ') : p.title}
                              onKeyDown={e => { if (e.target === e.currentTarget && !isLocked && e.key === 'Enter') window.open('https://leetcode.com/problems/' + p.slug + '/', '_blank', 'noopener,noreferrer'); }}
                              style={{
                                height: ROW_HEIGHT,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-3)',
                                padding: '0 var(--space-3)',
                                borderBottom: '1px solid var(--color-border-muted)',
                                opacity: isLocked ? 0.4 : 1,
                                cursor: isLocked ? 'not-allowed' : 'pointer',
                                color: isLocked ? 'var(--color-text-tertiary)' : 'var(--color-text-secondary)',
                                transition: 'background var(--motion-instant)',
                                background: isVerified ? 'var(--color-accent-green)' : isSolved ? 'var(--tint-green)' : 'transparent',
                              }}
                              onMouseEnter={(e) => {
                                if (!isLocked) e.currentTarget.style.background = isVerified ? 'var(--color-accent-green)' : isSolved ? 'var(--tint-green)' : 'var(--color-surface-muted)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.background = isVerified ? 'var(--color-accent-green)' : isSolved ? 'var(--tint-green)' : 'transparent';
                              }}
                              onClick={() => {
                                if (!isLocked && p.slug) {
                                  window.open(`https://leetcode.com/problems/${p.slug}/`, '_blank', 'noopener,noreferrer');
                                }
                              }}
                            >
                              <input type="checkbox" aria-label={'Mark ' + p.title + ' solved'} checked={isSolved}
                                disabled={isLocked || isVerified || saving !== null}
                                onClick={e => e.stopPropagation()}
                                onChange={() => handleToggle(p.slug, prog?.status)} />
                              {/* Status icon */}
                              <span style={{ width: 20, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                                {isSolved ? (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-easy)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                ) : isLocked ? (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                  </svg>
                                ) : (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                  </svg>
                                )}
                              </span>

                              {/* Problem number */}
                              <span style={{ fontFamily: 'var(--font-family-mono)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', minWidth: 36, textAlign: 'right' }}>
                                #{p.id}
                              </span>

                              {/* Title */}
                              <span style={{
                                flex: 1,
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 800,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                color: isVerified ? 'var(--color-text-primary)' : isSolved ? 'var(--color-text-secondary)' : 'var(--color-text-primary)',
                                textDecoration: isSolved && !isVerified ? 'line-through' : 'none',
                              }}>
                                {p.title}
                              </span>

                              {/* Pattern tag */}
                              <span style={{
                                fontSize: 9,
                                fontWeight: 700,
                                color: 'var(--color-text-tertiary)',
                                background: 'var(--color-surface-muted)',
                                padding: '1px 6px',
                                borderRadius: 3,
                                border: '1px solid var(--color-border-muted)',
                                whiteSpace: 'nowrap',
                              }}
                                className="mobile-hidden"
                              >
                                {p.curriculumTopic}
                              </span>

                              {/* Importance badge */}
                              <span
                                className="comic-badge"
                                style={{
                                  fontSize: 9,
                                  padding: '1px 5px',
                                  borderColor: getImportanceColor(p.importance),
                                  color: getImportanceColor(p.importance),
                                }}
                              >
                                {p.importance}
                              </span>

                              {/* Difficulty badge */}
                              <span
                                className="comic-badge"
                                style={{
                                  fontSize: 9,
                                  padding: '1px 5px',
                                  borderColor: getDifficultyColor(p.difficulty),
                                  color: getDifficultyColor(p.difficulty),
                                }}
                              >
                                {p.difficulty}
                              </span>

                              {/* Acceptance rate */}
                              {p.acceptanceRate > 0 && (
                                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', minWidth: 40, textAlign: 'right' }}
                                  className="mobile-hidden"
                                >
                                  {p.acceptanceRate.toFixed(1)}%
                                </span>
                              )}
                            </div>
                            <div style={{padding:'4px 12px 10px',display:'flex',gap:10,flexWrap:'wrap',fontSize:'var(--font-size-xs)',color:'var(--color-text-secondary)'}}>
                              {isLocked?<><span>Learn these topics to unlock:</span>{missingPrereqs.map(topic=><Link key={topic} style={{color:'var(--color-text-primary)',textDecoration:'underline'}} href={'/my-topics#learn-'+topic.toLowerCase().replace(/[^a-z0-9]+/g,'-')}>{topic}</Link>)}</>:<Link href={'/notebook?problem='+encodeURIComponent(p.slug)} style={{color:'var(--color-text-secondary)',textDecoration:'underline'}}>Notes and mistakes</Link>}
                            </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      // Placeholder to maintain scroll position
                      <div style={{ height: problems.length * (ROW_HEIGHT + 32) }} />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-only { display: none !important; }
          .mobile-hidden { display: none !important; }
          .mobile-filter-toggle { display: block !important; }
        }
        @media (min-width: 769px) {
          .mobile-filter-toggle { display: none !important; }
        }
      `}</style>
    </div>
  );
}
