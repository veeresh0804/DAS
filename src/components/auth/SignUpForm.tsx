'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function SignUpForm() {
  const router = useRouter();
  const {signUp} = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [leetcodeUsername, setLeetcodeUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const signUpError = await signUp(email,password,name,leetcodeUsername);

    if (signUpError) {
      setError(signUpError);
      setLoading(false);
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
      <Input label="Name" type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Your name" />
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
      <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} placeholder="At least 8 characters" />
      <Input label="LeetCode Username (optional)" type="text" value={leetcodeUsername} onChange={(e) => setLeetcodeUsername(e.target.value)} placeholder="your_leetcode_id" />
      {error && <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-danger)', margin: 0, fontFamily: 'var(--font-family-primary)', fontWeight: 700 }}>⚠️ {error}</p>}
      <Button type="submit" size="lg" fullWidth loading={loading}>
        {loading ? 'Creating account...' : '🎉 Create Account'}
      </Button>
    </form>
  );
}
