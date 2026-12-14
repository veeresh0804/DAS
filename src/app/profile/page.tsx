'use client';
import { client } from '@/lib/neon/client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { getStoredProfile, saveStoredProfile } from '@/lib/storage';
import { useToast } from '@/components/ui/Toast';
import ScrollReveal from '@/components/ui/ScrollReveal';

export default function ProfilePage() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const [name, setName] = useState(profile?.name || '');
  const [leetcodeUser, setLeetcodeUser] = useState(profile?.leetcodeUsername || '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const stored = profile ? { name: profile.name, leetcodeUsername: profile.leetcodeUsername ?? '' } : getStoredProfile(user.id);
    if (stored) {
      setName(stored.name);
      setLeetcodeUser(stored.leetcodeUsername);
    }
  }, [user?.id, profile]);

  const handleSave = async () => {
    if (!user?.id) return;
    const { error } = await client.from('profiles').update({name: name.trim(), leetcode_username: leetcodeUser.trim() || null}).eq('id', user.id);
    if (error) { addToast('Could not save profile', 'error'); return; }
    await refreshProfile();
    saveStoredProfile(user.id, { name, leetcodeUsername: leetcodeUser });
    setSaved(true);
    addToast('Profile saved!', 'success');
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={{ maxWidth: 600 }}>
      <div style={{ marginBottom: 'var(--space-7)' }} data-reveal>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>Profile</h1>
        <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>Manage your account settings</p>
      </div>

      <ScrollReveal>
        <Card padding="var(--space-7)" style={{ marginBottom: 'var(--space-7)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-7)', marginBottom: 'var(--space-7)' }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                border: '2px solid var(--color-accent-primary)',
                background: 'var(--color-surface-muted)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'var(--font-size-2xl)',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
              }}
            >
              {(name || 'U')[0].toUpperCase()}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 'var(--font-size-xl)', fontWeight: 600, color: 'var(--color-text-primary)' }}>{name || 'User'}</h3>
              <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-lg)', color: 'var(--color-text-tertiary)' }}>
                {profile?.role === 'admin' ? 'Admin' : 'Student'} &middot; {user?.email}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-7)' }}>
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="LeetCode Username" value={leetcodeUser} onChange={(e) => setLeetcodeUser(e.target.value)} placeholder="your_leetcode_id" />
            <Input label="Email" value={user?.email || ''} disabled />
            <div style={{ display: 'flex', gap: 'var(--space-5)', marginTop: 'var(--space-4)', alignItems: 'center' }}>
              <Button onClick={handleSave}>{saved ? 'Saved!' : 'Save Changes'}</Button>
              {saved && <span style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-success)' }}>&#10003; Profile saved</span>}
              <Button variant="ghost" onClick={signOut}>Sign Out</Button>
            </div>
          </div>
        </Card>
      </ScrollReveal>
    </div>
  );
}
