'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { SkeletonCard } from '@/components/ui/Skeleton';

interface CategoryInfo {
  slug: string;
  label: string;
  icon: string;
  color: string;
  description: string;
  locked: boolean;
}

const CATEGORIES: CategoryInfo[] = [
  { slug: 'dsa450', label: 'DSA 450', icon: '🎯', color: 'red', description: 'Love Babbar\'s DSA 450 — curated 448 problems across 15 topics', locked: false },
  { slug: 'database', label: 'SQL — Database', icon: '🗄️', color: 'blue', description: 'LeetCode SQL problems tagged as database', locked: false },
  { slug: 'shell', label: 'SQL — Shell', icon: '🐚', color: 'green', description: 'LeetCode Shell/Bash scripting problems', locked: false },
  { slug: 'company', label: 'Company-Based', icon: '🏢', color: 'purple', description: 'Problems grouped by company', locked: true },
  { slug: 'interview', label: 'Interview Prep', icon: '🎤', color: 'red', description: 'Curated interview question sets', locked: true },
  { slug: 'os', label: 'Operating Systems', icon: '💻', color: 'yellow', description: 'OS concepts and MCQs', locked: true },
  { slug: 'cn', label: 'Computer Networks', icon: '🌐', color: 'blue', description: 'Networking concepts and MCQs', locked: true },
  { slug: 'dbms', label: 'DBMS', icon: '🗃️', color: 'purple', description: 'Database management system concepts', locked: true },
];

const COLOR_MAP: Record<string, { bg: string; border: string }> = {
  blue: { bg: 'var(--tint-blue)', border: 'var(--color-accent-blue)' },
  green: { bg: 'var(--tint-green)', border: 'var(--color-accent-green)' },
  purple: { bg: 'var(--tint-purple)', border: 'var(--color-accent-purple)' },
  red: { bg: 'var(--tint-red)', border: 'var(--color-accent-primary)' },
  yellow: { bg: 'var(--tint-yellow)', border: 'var(--color-accent-yellow)' },
};

export default function PreparationPage() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all(
      CATEGORIES.filter((c) => !c.locked).map((c) =>
        fetch(`/api/preparation?category=${c.slug}&pageSize=1`)
          .then((r) => r.json())
          .then((json) => ({ slug: c.slug, total: json.total ?? 0 }))
      )
    )
      .then((results) => {
        const map: Record<string, number> = {};
        for (const r of results) map[r.slug] = r.total;
        setCounts(map);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-6)' }} data-reveal>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="icon-chip icon-chip--yellow" style={{ width: 48, height: 48, fontSize: 24 }} aria-hidden="true">📚</span>
          <div>
            <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, fontFamily: 'var(--font-family-display)' }}>
              Preparation
            </h1>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>
              SQL questions, company-based problems, and interview prep
            </p>
          </div>
        </div>
      </div>

      <ScrollReveal>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 'var(--space-4)',
          }}
        >
          {CATEGORIES.map((cat) => {
            const colors = COLOR_MAP[cat.color] ?? COLOR_MAP.blue;
            const count = counts[cat.slug] ?? 0;

            if (cat.locked) {
              return (
                <div
                  key={cat.slug}
                  className="comic-card comic-card--static"
                  style={{
                    padding: 'var(--space-5)',
                    opacity: 0.5,
                    cursor: 'not-allowed',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ position: 'absolute', top: 12, right: 12, fontSize: 20 }}>🔒</div>
                  <div style={{ fontSize: 36, marginBottom: 'var(--space-2)' }}>{cat.icon}</div>
                  <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, margin: '0 0 var(--space-1)', fontFamily: 'var(--font-family-display)' }}>
                    {cat.label}
                  </h3>
                  <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: 0 }}>
                    {cat.description}
                  </p>
                  <div style={{ marginTop: 'var(--space-3)', fontSize: 'var(--font-size-xs)', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                    Coming Soon
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={cat.slug}
                href={`/preparation/${cat.slug}`}
                className="comic-card"
                style={{
                  padding: 'var(--space-5)',
                  display: 'block',
                  textDecoration: 'none',
                  border: `3px solid ${colors.border}`,
                  background: colors.bg,
                }}
              >
                <div style={{ fontSize: 36, marginBottom: 'var(--space-2)' }}>{cat.icon}</div>
                <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, margin: '0 0 var(--space-1)', fontFamily: 'var(--font-family-display)', color: 'var(--color-text-primary)' }}>
                  {cat.label}
                </h3>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', margin: '0 0 var(--space-3)' }}>
                  {cat.description}
                </p>
                {loading ? (
                  <div className="skeleton" style={{ height: 20, width: 80, borderRadius: 4 }} />
                ) : (
                  <span className="comic-badge comic-badge--solved" style={{ fontSize: 'var(--font-size-sm)' }}>
                    {count} questions
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </ScrollReveal>
    </div>
  );
}
