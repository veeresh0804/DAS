'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getSettings, saveSettings, resetAllProgress } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import ScrollReveal from '@/components/ui/ScrollReveal';

export default function SettingsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const userId = user?.id ?? '';
  const [decayDays, setDecayDays] = useState(7);
  const [dailyTarget, setDailyTarget] = useState(5);
  const [saved, setSaved] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  useEffect(() => {
    const s = getSettings(userId);
    setDecayDays(s.decayDays);
    setDailyTarget(s.dailyTarget);
  }, [userId]);

  const handleSave = () => {
    saveSettings(userId, { decayDays, dailyTarget });
    setSaved(true);
    addToast('Settings saved!', 'success');
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = async () => {
    try { await resetAllProgress(userId); }
    catch { addToast('Could not reset progress. Please try again.', 'error'); return; }
    setResetConfirm(false);
    addToast('Learning progress reset', 'info');
    window.location.reload();
  };

  return (
    <div style={{ maxWidth: 600 }}>
      <div style={{ marginBottom: 'var(--space-7)' }} data-reveal>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>Settings</h1>
        <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>Configure your preferences</p>
      </div>

      <ScrollReveal>
        <Card padding="var(--space-7)" style={{ marginBottom: 'var(--space-7)' }}>
          <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, margin: '0 0 var(--space-7)', color: 'var(--color-text-primary)' }}>Learning Preferences</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-7)' }}>
            <div>
              <label style={{ fontSize: 'var(--font-size-lg)', fontWeight: 500, color: 'var(--color-text-tertiary)', display: 'block', marginBottom: 'var(--space-3)' }}>
                Revision Decay Threshold (days)
              </label>
              <input
                type="number"
                value={decayDays}
                onChange={(e) => setDecayDays(parseInt(e.target.value) || 7)}
                aria-label="Decay threshold in days"
                style={{
                  width: 100,
                  padding: 'var(--space-4) var(--space-5)',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--color-border-muted)',
                  background: 'var(--color-surface-muted)',
                  color: 'var(--color-text-primary)',
                  fontSize: 'var(--font-size-lg)',
                  outline: 'none',
                }}
              />
              <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 'var(--space-2) 0 0' }}>Topics untouched for this many days will show decay flags.</p>
            </div>
            <div>
              <label style={{ fontSize: 'var(--font-size-lg)', fontWeight: 500, color: 'var(--color-text-tertiary)', display: 'block', marginBottom: 'var(--space-3)' }}>
                Daily Problem Target
              </label>
              <input
                type="number"
                value={dailyTarget}
                onChange={(e) => setDailyTarget(parseInt(e.target.value) || 5)}
                aria-label="Daily problem target"
                style={{
                  width: 100,
                  padding: 'var(--space-4) var(--space-5)',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--color-border-muted)',
                  background: 'var(--color-surface-muted)',
                  color: 'var(--color-text-primary)',
                  fontSize: 'var(--font-size-lg)',
                  outline: 'none',
                }}
              />
            </div>
            <div style={{ marginTop: 'var(--space-4)', display: 'flex', alignItems: 'center', gap: 'var(--space-5)' }}>
              <Button onClick={handleSave}>{saved ? 'Saved!' : 'Save Settings'}</Button>
              {saved && <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-success)' }}>&#10003; Settings saved</span>}
            </div>
          </div>
        </Card>
      </ScrollReveal>

      <ScrollReveal>
        <Card padding="var(--space-7)">
          <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, margin: '0 0 var(--space-3)', color: 'var(--color-danger)' }}>Danger Zone</h3>
          <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text-tertiary)', margin: '0 0 var(--space-5)' }}>
            Reset manual solves, learned topics, roadmap, interview progress and study logs. Verified solves, bookmarks, reports and streak records are preserved. This cannot be undone.
          </p>
          {resetConfirm ? (
            <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-danger)' }}>Are you sure?</span>
              <Button variant="danger" onClick={handleReset}>Confirm Reset</Button>
              <Button variant="ghost" onClick={() => setResetConfirm(false)}>Cancel</Button>
            </div>
          ) : (
            <Button variant="danger" onClick={() => setResetConfirm(true)}>Reset Learning Progress</Button>
          )}
        </Card>
      </ScrollReveal>
    </div>
  );
}
