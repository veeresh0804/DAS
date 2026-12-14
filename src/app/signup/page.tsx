'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import SignUpForm from '@/components/auth/SignUpForm';
import { Button } from '@/components/ui/Button';
import { GithubIcon } from '@/components/ui/GithubIcon';

export default function SignUpPage() {
  const { user, loading, signInWithGithub } = useAuth();
  const router = useRouter();
  const [githubError,setGithubError] = useState('');
  const [githubLoading, setGithubLoading] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [user, loading, router]);

  if (loading) return <div style={{ textAlign: 'center', padding: 64, color: 'var(--color-text-tertiary)', fontWeight: 700 }}>Loading…</div>;
  if (user) return null;

  const handleGithub = async () => {
    setGithubLoading(true);
    try {await signInWithGithub();}
    catch {setGithubError('GitHub sign-in is currently unavailable. Please use email and password.');}
    finally {setGithubLoading(false);}
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', minHeight: '100vh', padding: 'var(--space-6) var(--space-4)' }}>
      <div className="comic-card comic-card--static animate-pop" style={{ width: '100%', maxWidth: 420, padding: 'var(--space-6)' }}>
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-5)' }}>
          <div
            className="animate-float"
            style={{ width: 64, height: 64, margin: '0 auto var(--space-3)', borderRadius: 'var(--radius-md)', background: 'var(--color-accent-green)', border: '3px solid var(--color-border-dark)', boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}
            aria-hidden="true"
          >
            🎮
          </div>
          <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: '0 0 var(--space-1)', fontFamily: 'var(--font-family-display)', color: 'var(--color-text-primary)' }}>Start your journey! 🚀</h1>
          <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: 0, fontWeight: 700 }}>Track your Java + DSA adventure.</p>
        </div>

        <Button variant="secondary" size="lg" fullWidth onClick={handleGithub} disabled={githubLoading} style={{ marginBottom: 'var(--space-4)' }}>
          <GithubIcon /> {githubLoading ? 'Redirecting...' : 'Continue with GitHub'}
        </Button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
          <hr style={{ flex: 1, border: 'none', borderTop: '3px solid var(--color-border-muted)' }} />
          <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)', fontWeight: 700 }}>or</span>
          <hr style={{ flex: 1, border: 'none', borderTop: '3px solid var(--color-border-muted)' }} />
        </div>

        {githubError && <p role="alert">{githubError}</p>}
        <SignUpForm />

        <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', textAlign: 'center', marginTop: 'var(--space-5)', fontWeight: 700 }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: 'var(--color-accent-primary)', fontWeight: 700 }}>Sign in →</Link>
        </p>
      </div>
    </div>
  );
}

