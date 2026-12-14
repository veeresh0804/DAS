'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { getLearnedTopics } from '@/lib/db';
import { TOPIC_GROUPS } from '@/lib/types';
import type { CurriculumTopic } from '@/lib/types';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

import problemsSummary from '@/lib/curriculum/problems-summary.json';

const topicProblemCounts: Record<string, number> = {};
for (const [k, v] of Object.entries(problemsSummary.topicBreakdown as Record<string, { total: number }>)) {
  topicProblemCounts[k] = v.total;
}

export default function CurriculumTopicsPage() {
  const { user } = useAuth();
  const [learned, setLearned] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    getLearnedTopics(user.id)
      .then((topics) => setLearned(new Set(topics)))
      .catch(() => setError('Could not load your topics. Please refresh to try again.'))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const totalTopics = TOPIC_GROUPS.reduce((sum, g) => sum + g.topics.length, 0);

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to view the curriculum.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      {error && <p role="alert">{error}</p>}
      <ScrollReveal>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-family-display)', fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0 }}>
              Curriculum Topics
            </h1>
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
              The full problem hierarchy grouped by topic.
            </p>
          </div>
          <Link href="/curriculum/sorted" className="comic-btn comic-btn--primary" style={{ minHeight: 44 }}>
            View sorted problems →
          </Link>
        </div>
      </ScrollReveal>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} height={110} />
          ))}
        </div>
      ) : (
        TOPIC_GROUPS.map((group) => {
          const learnedInGroup = group.topics.filter((t) => learned.has(t)).length;
          return (
            <ScrollReveal key={group.label}>
              <section style={{ marginBottom: 'var(--space-5)' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)', borderBottom: '2px solid var(--color-border-muted)', paddingBottom: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                  <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    {group.label}
                  </h2>
                  <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 700, color: learnedInGroup === group.topics.length ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
                    {learnedInGroup}/{group.topics.length} learned
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  {group.topics.map((topic: CurriculumTopic) => {
                    const isLearned = learned.has(topic);
                    return (
                      <Link
                        key={topic}
                        href={`/curriculum/sorted?topic=${encodeURIComponent(topic)}`}
                        className={isLearned ? 'comic-badge comic-badge--solved' : 'comic-badge'}
                        style={{ padding: '8px 12px', textDecoration: 'none', color: 'inherit' }}
                        title={`${topicProblemCounts[topic] ?? 0} problems`}
                      >
                        {isLearned ? '✓ ' : ''}{topic}
                        <span style={{ marginLeft: 6, opacity: 0.7 }}>{topicProblemCounts[topic] ?? 0}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </ScrollReveal>
          );
        })
      )}

      <ScrollReveal>
        <span className="comic-badge comic-badge--xp">
          📚 {totalTopics} topics · {(problemsSummary as { totalProblems?: number }).totalProblems ?? 3977} problems total
        </span>
      </ScrollReveal>
    </div>
  );
}
