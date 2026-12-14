'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/hooks/useAuth';
import StudentOverview from '@/components/admin/StudentOverview';
import TopicHeatmap from '@/components/admin/TopicHeatmap';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import ScrollReveal from '@/components/ui/ScrollReveal';
import type { StudentSummary } from '@/lib/types';

export default function AdminPage() {
  const { profile, loading } = useAuth();
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/students');
        if (res.ok) {
          const data = await res.json();
          setStudents(data.students ?? []);
        }
      } catch (e) {
        console.error('Failed to fetch students:', e);
      } finally {
        setLoadingStudents(false);
      }
    })();
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: 64, color: 'var(--color-text-tertiary)' }}>Loading...</div>;
  if (profile?.role !== 'admin') {
    return (
      <div style={{ textAlign: 'center', padding: 64 }}>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-text-primary)' }}>Access Denied</h1>
        <p style={{ color: 'var(--color-text-tertiary)' }}>Only admin accounts can view this page.</p>
      </div>
    );
  }

  const onPace = students.filter((s) => s.isOnPace).length;
  const behind = students.filter((s) => !s.isOnPace).length;
  const avgSolved = students.length > 0 ? Math.round(students.reduce((a, s) => a + s.totalSolved, 0) / students.length) : 0;

  return (
    <div>
      <div style={{ marginBottom: 'var(--space-7)' }} data-reveal>
        <h1 style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, margin: 0, color: 'var(--color-text-primary)' }}>Admin Dashboard</h1>
        <p style={{ fontSize: 'var(--font-size-lg)', color: 'var(--color-text-tertiary)', margin: 'var(--space-1) 0 0' }}>Group-wide student management</p>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-5)', marginBottom: 'var(--space-7)', flexWrap: 'wrap' }} data-reveal>
        <Badge variant="accent" style={{ padding: 'var(--space-4) var(--space-7)' }}>
          Students: <strong style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-mono)', marginLeft: 'var(--space-1)' }}>{students.length}</strong>
        </Badge>
        <Badge variant="success" style={{ padding: 'var(--space-4) var(--space-7)' }}>
          On Pace: <strong style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-mono)', marginLeft: 'var(--space-1)' }}>{onPace}</strong>
        </Badge>
        <Badge variant="danger" style={{ padding: 'var(--space-4) var(--space-7)' }}>
          Behind: <strong style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-mono)', marginLeft: 'var(--space-1)' }}>{behind}</strong>
        </Badge>
        <Badge variant="warning" style={{ padding: 'var(--space-4) var(--space-7)' }}>
          Avg Solved: <strong style={{ color: 'var(--color-text-primary)', fontFamily: 'var(--font-family-mono)', marginLeft: 'var(--space-1)' }}>{avgSolved}</strong>
        </Badge>
      </div>

      <ScrollReveal>
        <Card padding="var(--space-7)" style={{ marginBottom: 'var(--space-7)' }}>
          <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, margin: '0 0 var(--space-5)', color: 'var(--color-text-primary)' }}>Student Overview</h3>
          {loadingStudents ? (
            <div style={{ textAlign: 'center', padding: 32, color: 'var(--color-text-tertiary)' }}>Loading students...</div>
          ) : (
            <StudentOverview students={students} />
          )}
        </Card>
      </ScrollReveal>

      <ScrollReveal>
        <Card padding="var(--space-7)">
          <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, margin: '0 0 var(--space-2)', color: 'var(--color-text-primary)' }}>Group Topic Heatmap</h3>
          <p style={{ fontSize: 'var(--font-size-md)', color: 'var(--color-text-tertiary)', margin: '0 0 var(--space-5)' }}>
            How each student is progressing across topics.
          </p>
          <TopicHeatmap />
        </Card>
      </ScrollReveal>
    </div>
  );
}
