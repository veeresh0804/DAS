'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function LoginForm() {
  const router = useRouter();
  const {signInWithEmail} = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const signInError = await signInWithEmail(email,password);

    if (signInError) {
      setError(signInError);
      setLoading(false);
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
      <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Enter your password" />
      {error && <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-danger)', margin: 0, fontFamily: 'var(--font-family-primary)', fontWeight: 700 }}>⚠️ {error}</p>}
      <Button type="submit" size="lg" fullWidth loading={loading}>
        {loading ? 'Signing in...' : '🚀 Sign In'}
      </Button>
    </form>
  );
}
