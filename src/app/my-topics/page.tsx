'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/hooks/useAuth';
import { getLearnedTopics, toggleLearnedTopic } from '@/lib/db';
import { useToast } from '@/components/ui/Toast';
import { CURRICULUM_TOPICS, TOPIC_GROUPS } from '@/lib/types';
import type { CurriculumTopic } from '@/lib/types';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

import problemsSummary from '@/lib/curriculum/problems-summary.json';

const topicProblemCounts: Record<string, number> = {};
for (const [k, v] of Object.entries(problemsSummary.topicBreakdown as Record<string, { total: number }>)) {
  topicProblemCounts[k] = v.total;
}

export default function MyTopicsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [learned, setLearned] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);
  useEffect(()=>{
    if(loading||!window.location.hash)return;
    const target=document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    target?.scrollIntoView({block:'center'});
    target?.focus({preventScroll:true});
  },[loading]);

  useEffect(() => {
    if (!user?.id) return;
    getLearnedTopics(user.id).then((topics) => {
      setLearned(new Set(topics));
      setLoading(false);
    }).catch(() => { setError('Could not load your topics. Please refresh to try again.'); setLoading(false); });
  }, [user?.id]);

  const handleToggle = async (topic: CurriculumTopic) => {
    if (!user?.id || toggling || error) return;
    const isLearned = learned.has(topic);
    const newLearned = new Set(learned);
    if (isLearned) {
      newLearned.delete(topic);
    } else {
      newLearned.add(topic);
    }
    setLearned(newLearned);
    setToggling(topic);
    try {
      const saved = await toggleLearnedTopic(user.id, topic, !isLearned);
      setLearned(new Set(saved));
      addToast(isLearned ? 'Topic unlearned' : 'Topic learned', 'success');
    } catch {
      setLearned(learned);
      addToast('Failed to save topic', 'error');
    } finally {
      setToggling(null);
    }
  };

  const learnedCount = learned.size;
  const totalTopics = CURRICULUM_TOPICS.length - 1; // exclude Uncategorized

  if (!user) {
    return (
      <div className="comic-card" style={{ padding: 'var(--space-7)', textAlign: 'center' }}>
        <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Please log in to set your topics.</p>
      </div>
    );
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      {error && <p role="alert">{error}</p>}
      <ScrollReveal>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-secondary)', margin: 0, fontFamily: 'var(--font-family-display)' }}>
              My Topics
            </h1>
            <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
              Toggle the topics you have learned. Your problem list updates automatically.
            </p>
          </div>
          <span className="comic-badge" style={{ fontSize: 'var(--font-size-sm)', padding: '4px 12px' }}>
            {learnedCount} / {totalTopics} topics learned
          </span>
        </div>
      </ScrollReveal>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} height={120} />
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {TOPIC_GROUPS.map((group) => (
            <ScrollReveal key={group.label}>
              <div>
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
                  {group.label}
                </h2>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                  gap: 'var(--space-3)',
                }}>
                  {group.topics.map((topic) => {
                    const isLearned = learned.has(topic);
                    const isBusy = toggling === topic;
                    const count = topicProblemCounts[topic] ?? 0;

                    return (
                      <button
                        key={topic}
                        id={'learn-'+topic.toLowerCase().replace(/[^a-z0-9]+/g,'-')}
                        onClick={() => handleToggle(topic)}
                        disabled={isBusy || !!toggling || !!error}
                        style={{
                          background: isLearned ? 'var(--color-surface-raised)' : 'var(--color-surface-panel)',
                          border: '2px solid var(--color-border-dark)',
                          boxShadow: 'var(--shadow-1)',
                          borderRadius: 'var(--radius-sm)',
                          padding: 'var(--space-3)',
                          cursor: isBusy ? 'wait' : 'pointer',
                          opacity: isBusy ? 0.6 : 1,
                          pointerEvents: isBusy ? 'none' : 'auto',
                          color: 'var(--color-text-primary)',
                          textAlign: 'left',
                          position: 'relative',
                          transition: 'transform var(--motion-instant) var(--ease-out), box-shadow var(--motion-instant) var(--ease-out)',
                        }}
                        onMouseEnter={(e) => {
                          if (isBusy) return;
                          e.currentTarget.style.transform = 'translate(-2px, -2px)';
                          e.currentTarget.style.boxShadow = 'var(--shadow-2)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'none';
                          e.currentTarget.style.boxShadow = 'var(--shadow-1)';
                        }}
                      >
                        <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 700, display: 'block', paddingRight: 24 }}>
                          {topic}
                        </span>
                        <span style={{
                          fontSize: 'var(--font-size-xs)',
                          fontWeight: 700,
                          color: 'var(--color-text-tertiary)',
                          marginTop: 4,
                          display: 'block',
                        }}>
                          {count} problems
                        </span>
                        {isLearned && (
                          <span style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            width: 16,
                            height: 16,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-easy)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      )}

      {/* Sticky CTA bar */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 'var(--sidebar-width, 240px)',
        right: 0,
        height: 64,
        background: 'var(--color-surface-panel)',
        borderTop: '3px solid var(--color-border-dark)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        padding: '0 var(--space-6)',
        zIndex: 30,
      }}>
        <Link
          href="/curriculum/sorted"
          className="comic-btn comic-btn--primary"
          style={{ minHeight: 44, padding: '0 var(--space-5)', fontSize: 'var(--font-size-md)' }}
        >
          View My Problems →
        </Link>
      </div>
    </div>
  );
}
