'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/hooks/useAuth';

export default function LogoutPage() {
  const router = useRouter();
  const { signOut } = useAuth();

  useEffect(() => {
    signOut().then(() => router.push('/login'));
  }, [signOut, router]);

  return (
    <div style={{ textAlign: 'center', padding: 64 }}>
      <p style={{ color: 'var(--text-secondary)' }}>Signing out...</p>
    </div>
  );
}
