'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { useDebounce } from '@/lib/hooks/useDebounce';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

interface PrepProblem {
  id: number;
  source_id: number | null;
  title: string;
  slug: string;
  difficulty: string;
  url: string | null;
  acceptance_rate: number | null;
  paid_only: boolean;
  topics: string[];
  category: string;
  importance: string;
  topic_position: number;
  sort_order: number;
}

interface ProblemProgress {
  status: string;
  verification: string;
  submissionUrl?: string;
  solvedAt?: string;
}

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'] as const;
const PAGE_SIZE = 100;

const CATEGORY_LABELS: Record<string, string> = {
  dsa450: 'DSA 450',
  database: 'SQL — Database',
  shell: 'SQL — Shell',
  sql: 'SQL Questions',
};

const CATEGORY_ICONS: Record<string, string> = {
  dsa450: '🎯',
  database: '🗄️',
  shell: '🐚',
  sql: '🗄️',
};

function getDifficultyColor(d: string): string {
  if (d === 'Easy') return 'var(--color-accent-green)';
  if (d === 'Medium') return 'var(--color-accent-yellow)';
  return 'var(--color-danger)';
}

const selectStyle = {
  height: 44,
  padding: '0 var(--space-3)',
  borderRadius: 'var(--radius-pill)',
  border: '3px solid var(--color-border-dark)',
  background: 'var(--color-surface-white)',
  fontSize: 'var(--font-size-sm)',
  fontWeight: 700,
  fontFamily: 'var(--font-family-primary)',
  outline: 'none',
  cursor: 'pointer' as const,
};

export default function CategoryPage() {
  const params = useParams();
  const category = params.category as string;
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const [problems, setProblems] = useState<PrepProblem[]>([]);
  const [total, setTotal] = useState(0);
  const [progress, setProgress] = useState<Record<string, ProblemProgress>>({});
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [topic, setTopic] = useState('All');
  const [allTopics, setAllTopics] = useState<string[]>([]);

  const debouncedSearch = useDebounce(search, 300);
  const fetchId = useRef(0);
  const progressFetched = useRef(false);

  const totalPages = useMemo(() => Math.ceil(total / PAGE_SIZE), [total]);

  // Fetch available topics for this category
  useEffect(() => {
    if (!category) return;
    fetch(`/api/preparation?category=${category}&pageSize=1000`)
      .then((r) => r.json())
      .then((json) => {
        const topicSet = new Set<string>();
        for (const q of (json.data ?? [])) {
          for (const t of (q.topics ?? [])) {
            if (t) topicSet.add(t);
          }
        }
        setAllTopics(Array.from(topicSet).sort());
      })
      .catch(() => {});
  }, [category]);

  // Fetch problems
  useEffect(() => {
    const id = ++fetchId.current;
    const p = new URLSearchParams({ page: String(page), pageSize: '1000' });
    if (category) p.set('category', category);
    if (debouncedSearch) p.set('search', debouncedSearch);
    if (difficulty !== 'All') p.set('difficulty', difficulty);
    if (topic !== 'All') p.set('topic', topic);
    setLoading(true);

    fetch(`/api/preparation?${p}`)
      .then((r) => { if (!r.ok) throw new Error(r.statusText); return r.json(); })
      .then((json) => {
        if (id !== fetchId.current) return;
        setProblems(json.data ?? []);
        setTotal(json.total ?? 0);
        setLoading(false);
      })
      .catch(() => {
        if (id !== fetchId.current) return;
        setProblems([]);
        setTotal(0);
        setLoading(false);
      });
  }, [page, debouncedSearch, difficulty, topic, category]);

  // Reset to page 1 when any filter changes
  useEffect(() => { setPage(1); }, [debouncedSearch, difficulty, topic]);

  // Fetch user progress once on mount
  useEffect(() => {
    if (!userId || progressFetched.current) return;
    progressFetched.current = true;
    fetch(`/api/leetcode/progress?userId=${userId}`)
      .then((res) => res.json())
      .then((json) => setProgress(json.progress ?? {}));
  }, [userId]);

  const handleToggle = useCallback(async (slug: string, currentStatus: string | undefined) => {
    if (progress[slug]?.verification === 'verified') return;

    const newStatus = currentStatus === 'solved' ? 'none' : 'solved';
    const verification = newStatus === 'solved' ? 'manual' : 'pending';
    setProgress((prev) => ({ ...prev, [slug]: { ...prev[slug], status: newStatus, verification } }));
    await fetch('/api/leetcode/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, problemSlug: slug, status: newStatus, verification }),
    });
  }, [userId, progress]);

  const pageNumbers = useMemo(() => {
    const nums: number[] = [];
    for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) nums.push(i);
    return nums;
  }, [page, totalPages]);

  const label = CATEGORY_LABELS[category] ?? category;
  const icon = CATEGORY_ICONS[category] ?? '📋';

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-4)' }} data-reveal>
        <Link href="/preparation" style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: 'var(--color-accent-primary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          ← Back to Preparation
        </Link>
      </div>

      <div style={{ marginBottom: 'var(--space-6)' }} data-reveal>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="icon-chip icon-chip--blue" style={{ width: 48, height: 48, fontSize: 24 }} aria-hidden="true">{icon}</span>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, fontFamily: 'var(--font-family-display)' }}>
              {label}
            </h1>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
              {total} questions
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
            placeholder="Search questions..."
            aria-label="Search questions"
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

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            aria-label="Filter by difficulty"
            style={selectStyle}
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d === 'All' ? 'All Difficulties' : d}</option>
            ))}
          </select>

          {allTopics.length > 0 && (
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              aria-label="Filter by topic"
              style={{ ...selectStyle, maxWidth: 200 }}
            >
              <option value="All">All Topics</option>
              {allTopics.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          )}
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
            No questions found
          </p>
          <p style={{ color: 'var(--color-text-tertiary)', margin: 'var(--space-2) 0 0' }}>
            Try adjusting your search or filters.
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {problems.map((q) => {
              const prog = progress[q.slug];
              const isVerified = prog?.verification === 'verified';
              const isSolved = prog?.status === 'solved';
              return (
                <div
                  key={q.id}
                  className="comic-card comic-card--static"
                  style={{
                    padding: 'var(--space-2) var(--space-4)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    background: isVerified ? 'var(--color-accent-green)' : isSolved ? 'var(--tint-green)' : 'var(--color-surface-white)',
                    border: '3px solid var(--color-border-dark)',
                    minHeight: 52,
                    flexWrap: 'wrap',
                  }}
                >
                  {/* Checkbox */}
                  <label
                    style={{ display: 'flex', alignItems: 'center', cursor: isVerified ? 'not-allowed' : 'pointer', flexShrink: 0 }}
                    title={isVerified ? 'Verified — locked' : undefined}
                  >
                    <input
                      type="checkbox"
                      checked={isSolved}
                      disabled={isVerified}
                      onChange={() => handleToggle(q.slug, prog?.status)}
                      style={{ width: 18, height: 18, accentColor: 'var(--color-accent-green)', cursor: isVerified ? 'not-allowed' : 'pointer' }}
                    />
                  </label>

                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', width: 36, flexShrink: 0, textAlign: 'right' }}>
                    {q.source_id ?? '—'}
                  </span>

                  <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                    {q.url ? (
                      <a
                        href={q.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontSize: 'var(--font-size-sm)',
                          fontWeight: 800,
                          color: isVerified ? 'var(--color-text-primary)' : isSolved ? 'var(--color-text-secondary)' : 'var(--color-text-primary)',
                          fontFamily: 'var(--font-family-primary)',
                          display: 'block',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          textDecoration: isSolved && !isVerified ? 'line-through' : 'none',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-accent-primary)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = isVerified ? 'var(--color-text-primary)' : isSolved ? 'var(--color-text-secondary)' : 'var(--color-text-primary)'; }}
                      >
                        {q.title}
                      </a>
                    ) : (
                      <span style={{
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: 800,
                        color: isVerified ? 'var(--color-text-primary)' : isSolved ? 'var(--color-text-secondary)' : 'var(--color-text-primary)',
                        fontFamily: 'var(--font-family-primary)',
                        textDecoration: isSolved && !isVerified ? 'line-through' : 'none',
                      }}>
                        {q.title}
                      </span>
                    )}
                  </div>

                <span style={{
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 700,
                  color: getDifficultyColor(q.difficulty),
                  background: 'var(--color-surface-muted)',
                  padding: '1px 8px',
                  borderRadius: 'var(--radius-pill)',
                  border: '2px solid var(--color-border-dark)',
                  flexShrink: 0,
                }}>
                  {q.difficulty}
                </span>

                {q.acceptance_rate != null && (
                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-tertiary)', flexShrink: 0 }}>
                    {q.acceptance_rate}%
                  </span>
                )}

                {q.paid_only && (
                  <span className="comic-badge" style={{ fontSize: 9, padding: '1px 5px', background: 'var(--color-surface-muted)', color: 'var(--color-text-muted)' }}>
                    💎 Premium
                  </span>
                )}

                <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', maxWidth: 120, flexShrink: 0 }}>
                  {(q.topics ?? []).slice(0, 2).map((t) => (
                    <span key={t} style={{ fontSize: 9, fontWeight: 700, color: 'var(--color-text-tertiary)', background: 'var(--color-surface-muted)', padding: '1px 5px', borderRadius: 3, border: '1px solid var(--color-border-muted)', whiteSpace: 'nowrap' }}>{t}</span>
                  ))}
                </div>

                <span className={`comic-badge comic-badge--${q.importance === 'Core' ? 'solved' : q.importance === 'Practice' ? 'review' : 'locked'}`} style={{ fontSize: 9, padding: '1px 5px' }}>
                  {q.importance}
                </span>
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
