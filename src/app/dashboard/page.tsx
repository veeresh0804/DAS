'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { getLearnedTopics } from '@/lib/db';
import { SkeletonCard } from '@/components/ui/Skeleton';
import Link from 'next/link';

import { recommendProblems } from '@/lib/curriculum/learning';
import type { SortedProblem } from '@/lib/types';

export default function DashboardPage() {
  return <><section style={{padding:'var(--space-5)',marginBottom:'var(--space-5)',border:'2px solid var(--color-border-muted)',borderRadius:12}}><h2>Make today’s practice count</h2><p>Your daily queue combines due reviews with unlocked problems. Set a weekly goal and capture what you learn.</p><div style={{display:'flex',gap:20,flexWrap:'wrap'}}><Link href="/practice">Open daily practice →</Link><Link href="/notebook">Mistake notebook</Link><Link href="/interview/coding">Coding interview</Link></div></section><DashboardRecommendations/></>;
}

function DashboardRecommendations() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [learnedTopics, setLearnedTopics] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [recommended, setRecommended] = useState<SortedProblem[]>([]);

  const [error, setError] = useState('');
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    (async () => {
      try {
        const [topics, progressResponse, problemsResponse] = await Promise.all([
          getLearnedTopics(userId), fetch('/api/leetcode/progress?userId=' + userId), fetch('/api/problems/sorted?all=1'),
        ]);
        if (!progressResponse.ok || !problemsResponse.ok) throw new Error('Could not load recommendations. Please refresh to try again.');
        const [progressData, problemsData] = await Promise.all([progressResponse.json(), problemsResponse.json()]);
        if (cancelled) return;
        const learned = new Set(topics);
        setLearnedTopics(learned);
        setRecommended(recommendProblems(problemsData.problems, learned, progressData.progress));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load recommendations.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [userId]);

  if (error) return <p role="alert">{error}</p>;

  if (loading) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)' }}>
        <SkeletonCard height={60} />
        <div style={{ marginTop: 'var(--space-4)' }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ marginBottom: 'var(--space-3)' }}>
              <SkeletonCard height={40} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Empty state - no learned topics
  if (learnedTopics.size === 0) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
        </div>
        <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 'var(--space-3)' }}>
          Select your learned topics to get recommendations
        </h3>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-5)', lineHeight: 1.5 }}>
          Go to My Topics page and mark which topics you&apos;ve learned to see personalized problem recommendations.
        </p>
        <a 
          href="/my-topics"
          className="comic-btn comic-btn--primary"
          style={{ padding: '0 var(--space-5)', height: 44 }}
        >
          Go to My Topics
        </a>
      </div>
    );
  }

  // Empty state - no recommended Core problems available
  if (recommended.length === 0) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 'var(--space-3)' }}>
          You&apos;ve solved all Core problems for your current topics!
        </h3>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: 'var(--space-5)', lineHeight: 1.5 }}>
          Learn a new topic to unlock more Core problems to solve.
        </p>
        <a 
          href="/my-topics"
          className="comic-btn comic-btn--primary"
          style={{ padding: '0 var(--space-5)', height: 44 }}
        >
          Add Topics
        </a>
      </div>
    );
  }

  // Main widget with recommended problems
  return (
    <div className="comic-card" style={{ padding: 'var(--space-5)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-5)' }}>
        <div>
          <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, margin: 0, marginBottom: 'var(--space-2)' }}>
            Recommended For You
          </h2>
          <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>
            Based on {learnedTopics.size} topics you&apos;ve learned
          </p>
        </div>
        <a 
          href="/curriculum/sorted"
          style={{ 
            fontSize: 'var(--font-size-xs)', 
            fontWeight: 700, 
            color: 'var(--color-text-accent)',
            textDecoration: 'none',
            cursor: 'pointer'
          }}
          onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
          onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
        >
          View all →
        </a>
      </div>

      {/* Recommended problems list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {recommended.map((problem) => (
          <a
            key={problem.id}
            href={`https://leetcode.com/problems/${problem.slug}/`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ 
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              padding: 'var(--space-3)',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border-muted)',
              textDecoration: 'none',
              color: 'inherit',
              transition: 'all var(--motion-instant) var(--ease-out)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--color-surface-muted)';
              e.currentTarget.style.transform = 'translateX(4px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.transform = 'none';
            }}
          >
            {/* Problem number and status */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 'var(--space-2)',
              minWidth: 60
            }}>
              <span style={{ 
                fontFamily: 'var(--font-family-mono)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                color: 'var(--color-text-tertiary)'
              }}>
                #{problem.id}
              </span>
              <span style={{ 
                width: 20, 
                height: 20, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center'
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-easy)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </span>
            </div>

            {/* Problem title */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 style={{ 
                fontSize: 'var(--font-size-sm)', 
                fontWeight: 800,
                margin: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                {problem.title}
              </h3>
            </div>

            {/* Topic badge */}
            <div style={{ 
              fontSize: 'var(--font-size-xs)',
              color: 'var(--color-text-tertiary)',
              minWidth: 80,
              textAlign: 'right'
            }}>
              {problem.curriculumTopic}
            </div>

            {/* Difficulty badge */}
            <span 
              className="comic-badge"
              style={{ 
                fontSize: 'var(--font-size-xs)',
                padding: '1px 6px',
                borderColor: problem.difficulty === 'Easy' ? 'var(--color-easy)' : 
                           problem.difficulty === 'Medium' ? 'var(--color-medium)' : 'var(--color-hard)',
                color: problem.difficulty === 'Easy' ? 'var(--color-easy)' : 
                      problem.difficulty === 'Medium' ? 'var(--color-medium)' : 'var(--color-hard)'
              }}
            >
              {problem.difficulty}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
