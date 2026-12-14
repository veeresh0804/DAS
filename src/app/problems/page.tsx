'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/lib/hooks/useAuth';
import { useDebounce } from '@/lib/hooks/useDebounce';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

interface LeetCodeProblem {
  id: number;
  leetcode_id: number;
  title: string;
  slug: string;
  difficulty: string;
  topics: string[];
  url: string;
  tags: string[];
}

interface ProblemProgress {
  status: string;
  verification: string;
  submissionUrl?: string;
  solvedAt?: string;
}

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'] as const;
const PAGE_SIZE = 100;

// Must match the server-side validation in /api/verify and leetcodeVerify.ts.
const SUBMISSION_URL_PATTERN = /^https:\/\/leetcode\.com\/submissions\/detail\/\d+\/?$/;

type VerifyMsg = { kind: 'notAccepted' | 'error'; text: string } | null;

function getDifficultyColor(d: string): string {
  if (d === 'Easy') return 'var(--color-accent-green)';
  if (d === 'Medium') return 'var(--color-accent-yellow)';
  return 'var(--color-danger)';
}

function InlineSpinner({ size = 16 }: { size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        border: '3px solid var(--color-border-muted)',
        borderTopColor: 'var(--color-accent-primary)',
        borderRadius: '50%',
        animation: 'spin 0.7s linear infinite',
      }}
    />
  );
}

export default function ProblemsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const userId = user?.id ?? '';

  const [problems, setProblems] = useState<LeetCodeProblem[]>([]);
  const [total, setTotal] = useState(0);
  const [progress, setProgress] = useState<Record<string, ProblemProgress>>({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');
  const [allTopics, setAllTopics] = useState<string[]>([]);

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<VerifyMsg>(null);

  const debouncedSearch = useDebounce(search, 300);
  const progressFetched = useRef(false);
  const fetchId = useRef(0);

  const totalPages = useMemo(() => Math.ceil(total / PAGE_SIZE), [total]);

  // Fetch all unique topics on mount
  useEffect(() => {
    fetch('/api/leetcode/topics')
      .then((res) => res.json())
      .then((json) => {
        if (json.topics) setAllTopics(json.topics);
      });
  }, []);

  // Fetch problems when page or any filter changes
  useEffect(() => {
    const id = ++fetchId.current;

    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
    });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (difficulty !== 'All') params.set('difficulty', difficulty);
    if (topicFilter !== 'All') params.set('topic', topicFilter);
    setLoading(true);

    fetch(`/api/leetcode/problems?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error(res.statusText);
        return res.json();
      })
      .then((json) => {
        if (id !== fetchId.current) return;
        setProblems(json.problems ?? []);
        setTotal(json.total ?? 0);
        setLoading(false);
      })
      .catch(() => {
        if (id !== fetchId.current) return;
        setProblems([]);
        setTotal(0);
        setLoading(false);
      });
  }, [page, debouncedSearch, difficulty, topicFilter]);

  // Reset to page 1 when any filter changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, difficulty, topicFilter]);

  // Fetch user progress once on mount
  useEffect(() => {
    if (!userId || progressFetched.current) return;
    progressFetched.current = true;
    fetch(`/api/leetcode/progress?userId=${userId}`)
      .then((res) => res.json())
      .then((json) => setProgress(json.progress ?? {}));
  }, [userId]);

  const handleToggle = useCallback(async (slug: string, currentStatus: string | undefined) => {
    // A verified problem is locked — it cannot be un-solved from the checkbox.
    if (progress[slug]?.verification === 'verified') return;

    const newStatus = currentStatus === 'solved' ? 'none' : 'solved';
    const verification = newStatus === 'solved' ? 'manual' : 'pending';
    setProgress((prev) => ({ ...prev, [slug]: { ...prev[slug], status: newStatus, verification } }));
    const previous = progress[slug];
    try {
    const response = await fetch('/api/leetcode/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, problemSlug: slug, status: newStatus, verification }),
    });
    if (!response.ok) throw new Error('Save failed');
    } catch {
      setProgress(prev => { const next = {...prev}; if (previous) next[slug] = previous; else delete next[slug]; return next; });
      addToast('Could not save progress. Please try again.', 'error');
    }

  }, [userId, progress, addToast]);

  const openEditor = useCallback((slug: string, existingUrl?: string) => {
    setEditingSlug(slug);
    setEditUrl(existingUrl ?? '');
    setVerifyMsg(null);
  }, []);

  const closeEditor = useCallback(() => {
    setEditingSlug(null);
    setEditUrl('');
    setVerifyMsg(null);
  }, []);

  // Try auto-verify via LeetCode scraper. Falls back to saving with
  // manual verification when the scraper is unavailable (session
  // expired, timeout, etc.) so the user's submission URL is never lost.
  const saveManual = useCallback(async (slug: string, url: string) => {
    const response = await fetch('/api/leetcode/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, problemSlug: slug, status: 'solved', verification: 'manual', submissionUrl: url }),
    });
    if (!response.ok) throw new Error('Could not save progress');
    setProgress((prev) => ({
      ...prev,
      [slug]: { ...prev[slug], submissionUrl: url, status: 'solved', verification: 'manual' },
    }));
  }, [userId]);

  const handleVerify = useCallback(async (slug: string) => {
    const url = editUrl.trim();

    if (!SUBMISSION_URL_PATTERN.test(url)) {
      setVerifyMsg({ kind: 'error', text: 'Enter a URL like https://leetcode.com/submissions/detail/123456789/' });
      return;
    }
    setVerifyMsg(null);
    setVerifying(true);
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionUrl: url, problemId: `leetcode:${slug}` }),
      });
      const data = await res.json();

      if (data.verified) {
        // Auto-verified — "Accepted" scraped from LeetCode + saved server-side.
        setProgress((prev) => ({
          ...prev,
          [slug]: {
            status: 'solved',
            verification: 'verified',
            submissionUrl: url,
            solvedAt: new Date().toISOString().slice(0, 10),
          },
        }));
        closeEditor();
      } else if (data.success) {
        // Scraped fine but verdict wasn't "Accepted".
        setVerifyMsg({ kind: 'notAccepted', text: `Not accepted — status: ${data.status ?? 'unknown'}` });
      } else {
        // Scraper unavailable — fall back to manual save.
        await saveManual(slug, url);
        setVerifyMsg({ kind: 'error', text: 'Auto-verify unavailable. Saved manually.' });
        setTimeout(closeEditor, 2000);
      }
    } catch {
      try {
        await saveManual(slug, url);
        setVerifyMsg({kind:'error', text:'Auto-verify unavailable. Saved manually.'});
        setTimeout(closeEditor, 2000);
      } catch {
        setVerifyMsg({kind:'error', text:'Could not save progress. Please try again.'});
      }
    } finally {
      setVerifying(false);
    }
  }, [editUrl, closeEditor, saveManual]);

  const solvedCount = useMemo(() =>
    Object.values(progress).filter((p) => p.status === 'solved').length,
  [progress]);

  const pageNumbers = useMemo(() => {
    const nums: number[] = [];
    for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) nums.push(i);
    return nums;
  }, [page, totalPages]);

  if (!userId) {
    return (
      <div style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please sign in to view problems.</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-6)' }} data-reveal>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="icon-chip icon-chip--purple" style={{ width: 48, height: 48, fontSize: 24 }} aria-hidden="true">📋</span>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, fontFamily: 'var(--font-family-display)' }}>
              LeetCode Problems
            </h1>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
              {total} problems &middot; {solvedCount} solved
            </p>
          </div>
        </div>
      </div>

      <ScrollReveal>
        <div className="comic-card" style={{ padding: 'var(--space-4)', marginBottom: 'var(--space-5)', display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search problems..."
            aria-label="Search problems"
            style={{
              flex: '1 1 200px',
              height: 44,
              padding: '0 var(--space-3)',
              borderRadius: 'var(--radius-pill)',
              border: '3px solid var(--color-border-dark)',
              background: 'var(--color-surface-white)',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 700,
              fontFamily: 'var(--font-family-primary)',
              outline: 'none',
            }}
          />

          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} aria-label="Filter by difficulty" style={{ height: 44, padding: '0 var(--space-3)', borderRadius: 'var(--radius-pill)', border: '3px solid var(--color-border-dark)', background: 'var(--color-surface-white)', fontSize: 'var(--font-size-sm)', fontWeight: 700, fontFamily: 'var(--font-family-primary)', outline: 'none', cursor: 'pointer' }}>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d === 'All' ? 'All Difficulties' : d}</option>
            ))}
          </select>

          <select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} aria-label="Filter by topic" style={{ height: 44, padding: '0 var(--space-3)', borderRadius: 'var(--radius-pill)', border: '3px solid var(--color-border-dark)', background: 'var(--color-surface-white)', fontSize: 'var(--font-size-sm)', fontWeight: 700, fontFamily: 'var(--font-family-primary)', outline: 'none', cursor: 'pointer', maxWidth: 200 }}>
            <option value="All">All Topics</option>
            {allTopics.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span className="comic-badge comic-badge--solved" style={{ fontSize: 'var(--font-size-sm)' }}>
              ✅ {solvedCount} solved
            </span>
          </div>
        </div>
      </ScrollReveal>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} height={56} />
          ))}
        </div>
      ) : problems.length === 0 ? (
        <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 'var(--space-3)' }}>🔍</div>
          <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, fontFamily: 'var(--font-family-display)', margin: 0 }}>
            No problems found
          </p>
          <p style={{ color: 'var(--color-text-tertiary)', margin: 'var(--space-2) 0 0' }}>
            Try adjusting your search or filters.
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {problems.map((problem) => {
              const prog = progress[problem.slug];
              const isVerified = prog?.verification === 'verified';
              const isSolved = prog?.status === 'solved';
              const isEditing = editingSlug === problem.slug;

              return (
                <div key={problem.slug} className="comic-card comic-card--static" style={{
                  padding: 'var(--space-2) var(--space-4)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  // Verified => solid green (locked). Manual solved => soft tint.
                  background: isVerified ? 'var(--color-accent-green)' : isSolved ? 'var(--tint-green)' : 'var(--color-surface-white)',
                  border: '3px solid var(--color-border-dark)',
                  boxShadow: isVerified ? 'var(--shadow-1)' : undefined,
                  minHeight: 52,
                  flexWrap: 'wrap',
                }}>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: isVerified ? 'not-allowed' : 'pointer', flexShrink: 0 }} title={isVerified ? 'Verified — locked' : undefined}>
                    <input type="checkbox" checked={isSolved} disabled={isVerified} onChange={() => handleToggle(problem.slug, prog?.status)} style={{ width: 20, height: 20, accentColor: 'var(--color-accent-green)', cursor: isVerified ? 'not-allowed' : 'pointer' }} />
                  </label>

                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', width: 36, flexShrink: 0, textAlign: 'right' }}>
                    {problem.leetcode_id}
                  </span>

                  <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                    <a href={problem.url} target="_blank" rel="noopener noreferrer" style={{
                      fontSize: 'var(--font-size-sm)',
                      // Verified rows: extra-bold, primary text, NOT struck through (it's an achievement).
                      fontWeight: isVerified ? 800 : 700,
                      color: isVerified ? 'var(--color-text-primary)' : isSolved ? 'var(--color-text-secondary)' : 'var(--color-text-primary)',
                      textDecoration: isSolved && !isVerified ? 'line-through' : 'none',
                      fontFamily: 'var(--font-family-primary)',
                      display: 'block',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-accent-primary)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = isVerified ? 'var(--color-text-primary)' : isSolved ? 'var(--color-text-secondary)' : 'var(--color-text-primary)'; }}>
                      {problem.title}
                    </a>
                  </div>

                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: getDifficultyColor(problem.difficulty), background: 'var(--color-surface-muted)', padding: '1px 8px', borderRadius: 'var(--radius-pill)', border: '2px solid var(--color-border-dark)', flexShrink: 0 }}>
                    {problem.difficulty}
                  </span>

                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', maxWidth: 160, flexShrink: 0 }}>
                    {problem.topics.slice(0, 2).map((t) => (
                      <span key={t} style={{ fontSize: 9, fontWeight: 700, color: 'var(--color-text-tertiary)', background: 'var(--color-surface-muted)', padding: '1px 5px', borderRadius: 3, border: '1px solid var(--color-border-muted)', whiteSpace: 'nowrap' }}>{t}</span>
                    ))}
                    {problem.topics.length > 2 && <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--color-text-tertiary)' }}>+{problem.topics.length - 2}</span>}
                  </div>

                  {problem.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: 3, flexShrink: 0 }}>
                      {problem.tags.map((t) => (
                        <span key={t} className="comic-badge comic-badge--streak" style={{ fontSize: 9, padding: '1px 5px' }}>{t}</span>
                      ))}
                    </div>
                  )}

                  {/* --- Action area --- */}
                  <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    {isVerified ? (
                      // Locked: no editing. Verified badge + read-only link to the submission.
                      <>
                        <span className="comic-badge" style={{ background: 'var(--color-surface-white)', color: 'var(--color-text-primary)', borderColor: 'var(--color-border-dark)' }} title="Verified by LeetCode — locked">
                          🛡️ Verified
                        </span>
                        {prog?.submissionUrl && (
                          <a href={prog.submissionUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-primary)', textDecoration: 'underline' }} title={prog.submissionUrl}>
                            View
                          </a>
                        )}
                      </>
                    ) : isEditing ? (
                      <>
                        <input type="url" value={editUrl} onChange={(e) => { setEditUrl(e.target.value); if (verifyMsg) setVerifyMsg(null); }} placeholder="https://leetcode.com/submissions/detail/123456789/" disabled={verifying} autoFocus style={{ width: 240, height: 30, padding: '0 var(--space-2)', borderRadius: 'var(--radius-pill)', border: `2px solid ${verifyMsg?.kind === 'error' ? 'var(--color-danger)' : 'var(--color-border-dark)'}`, fontSize: 'var(--font-size-xs)', fontWeight: 700, fontFamily: 'var(--font-family-primary)', outline: 'none' }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !verifying) handleVerify(problem.slug);
                            else if (e.key === 'Escape' && !verifying) closeEditor();
                          }} />
                        <button onClick={() => handleVerify(problem.slug)} disabled={verifying || !editUrl.trim()} className="comic-btn comic-btn--primary" style={{ height: 30, padding: '0 var(--space-2)', fontSize: 'var(--font-size-xs)', minHeight: 30 }}>
                          {verifying ? 'Checking…' : 'Verify'}
                        </button>
                        <button onClick={closeEditor} disabled={verifying} style={{ height: 30, padding: '0 var(--space-2)', fontSize: 'var(--font-size-xs)', background: 'none', border: '2px solid var(--color-border-dark)', borderRadius: 'var(--radius-pill)', fontWeight: 700, cursor: verifying ? 'not-allowed' : 'pointer' }}>Cancel</button>
                      </>
                    ) : (
                      <button onClick={() => openEditor(problem.slug, prog?.submissionUrl)} style={{ height: 30, padding: '0 var(--space-2)', fontSize: 'var(--font-size-xs)', fontWeight: 700, background: prog?.submissionUrl ? 'var(--tint-green)' : 'var(--color-surface-muted)', border: '2px solid var(--color-border-dark)', borderRadius: 'var(--radius-pill)', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'var(--font-family-primary)' }} title={prog?.submissionUrl || 'Verify with a submission URL'}>
                        {prog?.submissionUrl ? '🔗 Verify URL' : '＋ Verify URL'}
                      </button>
                    )}
                  </div>

                  {/* --- Status / loading line (wraps to its own row while editing) --- */}
                  {isEditing && (verifying || verifyMsg) && (
                    <div style={{ flexBasis: '100%', display: 'flex', alignItems: 'center', gap: 'var(--space-2)', paddingLeft: 40 }}>
                      {verifying ? (
                        <>
                          <InlineSpinner />
                          <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>Checking submission…</span>
                        </>
                      ) : verifyMsg?.kind === 'notAccepted' ? (
                        <span role="alert" style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-danger)' }}>✕ {verifyMsg.text}</span>
                      ) : verifyMsg?.kind === 'error' ? (
                        <span role="alert" style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-warning)' }}>⚠ {verifyMsg.text}</span>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-2)', marginTop: 'var(--space-6)', flexWrap: 'wrap' }}>
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="comic-btn comic-btn--secondary" style={{ minHeight: 38, padding: '0 var(--space-3)', fontSize: 'var(--font-size-sm)', opacity: page <= 1 ? 0.5 : 1 }}>← Prev</button>
              {pageNumbers.map((p) => (
                <button key={p} onClick={() => setPage(p)} className={p === page ? 'comic-btn comic-btn--primary' : 'comic-btn comic-btn--secondary'} style={{ minHeight: 38, minWidth: 38, padding: '0 var(--space-2)', fontSize: 'var(--font-size-sm)', fontWeight: 700 }}>{p}</button>
              ))}
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="comic-btn comic-btn--secondary" style={{ minHeight: 38, padding: '0 var(--space-3)', fontSize: 'var(--font-size-sm)', opacity: page >= totalPages ? 0.5 : 1 }}>Next →</button>
              <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-text-tertiary)' }}>Page {page} of {totalPages}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
