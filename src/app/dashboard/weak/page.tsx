'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { getProgress, computeDecayFlags, getSettings } from '@/lib/storage';
import DecayFlags from '@/components/dashboard/DecayFlags';
import ScrollReveal from '@/components/ui/ScrollReveal';
import { Card } from '@/components/ui/Card';
import type { DecayFlagItem } from '@/lib/types';

export default function WeakTopicsPage() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [loading, setLoading] = useState(true);
  const [decayFlags, setDecayFlags] = useState<DecayFlagItem[]>([]);

  useEffect(() => {
    (async () => {
      if (!userId) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const progress = await getProgress(userId);
        const settings = getSettings(userId);
        setDecayFlags(computeDecayFlags(progress, settings.decayDays));
      } catch (error) {
        console.error('Failed to load decay flags:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  // Show loading state
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--color-text-tertiary)' }}>
        <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700 }}>Loading decay flags...</div>
        <div style={{ marginTop: 'var(--space-3)' }}>Analyzing your topic mastery...</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-6)' }} data-reveal>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, fontFamily: 'var(--font-family-display)', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span className="icon-chip icon-chip--red" style={{ width: 48, height: 48, fontSize: 24 }} aria-hidden="true">⚠️</span>
          Weak Topics
        </h1>
        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-2) 0 0' }}>
          Topics needing attention — mastery below 50%
        </p>
      </div>

      <div style={{ display: 'grid', gap: 'var(--space-6)' }}>
        {/* ===== Revision decay flags ===== */}
        <ScrollReveal>
          <Card hover={false} padding="var(--space-6)">
            <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, margin: '0 0 var(--space-4)', fontFamily: 'var(--font-family-display)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <span className="icon-chip icon-chip--blue" style={{ width: 40, height: 40, fontSize: 18 }} aria-hidden="true">⏰</span>
              Revision Decay Flags
            </h3>
            <DecayFlags flags={decayFlags} />
          </Card>
        </ScrollReveal>
      </div>
    </div>
  );
}
