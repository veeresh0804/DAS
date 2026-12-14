'use client';

import { StudentSummary } from '@/lib/types';

export default function StudentOverview({ students }: { students: StudentSummary[] }) {
  return (
    <div className="comic-card" style={{
      overflowX: 'auto',
      padding: 'var(--space-5)',
      background: 'var(--color-surface-panel)',
      border: '2px solid var(--color-border-dark)',
      borderRadius: 'var(--radius-md)',
      boxShadow: 'var(--shadow-1)',
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-lg)' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid var(--color-border-dark)' }}>
            <th style={{ textAlign: 'left', padding: 'var(--space-4) var(--space-5)', color: 'var(--color-text-tertiary)', fontWeight: 700, fontSize: 'var(--font-size-sm)', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-family-primary)' }}>Name</th>
            <th style={{ textAlign: 'center', padding: 'var(--space-4) var(--space-5)', color: 'var(--color-text-tertiary)', fontWeight: 700, fontSize: 'var(--font-size-sm)', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-family-primary)' }}>Solved</th>
            <th style={{ textAlign: 'center', padding: 'var(--space-4) var(--space-5)', color: 'var(--color-text-tertiary)', fontWeight: 700, fontSize: 'var(--font-size-sm)', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-family-primary)' }}>Verified</th>
            <th style={{ textAlign: 'center', padding: 'var(--space-4) var(--space-5)', color: 'var(--color-text-tertiary)', fontWeight: 700, fontSize: 'var(--font-size-sm)', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-family-primary)' }}>Day</th>
            <th style={{ textAlign: 'center', padding: 'var(--space-4) var(--space-5)', color: 'var(--color-text-tertiary)', fontWeight: 700, fontSize: 'var(--font-size-sm)', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-family-primary)' }}>Streak</th>
            <th style={{ textAlign: 'center', padding: 'var(--space-4) var(--space-5)', color: 'var(--color-text-tertiary)', fontWeight: 700, fontSize: 'var(--font-size-sm)', textTransform: 'uppercase', letterSpacing: '0.1em', fontFamily: 'var(--font-family-primary)' }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s, i) => (
            <tr
              key={s.id}
              style={{
                borderBottom: '1px solid var(--color-border-muted)',
                transition: 'background var(--motion-fast) var(--ease-out)',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-surface-muted)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <td style={{ padding: 'var(--space-4) var(--space-5)', fontWeight: 700, color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-primary)' }}>{s.name}</td>
              <td style={{ padding: 'var(--space-4) var(--space-5)', textAlign: 'center', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>{s.totalSolved}</td>
              <td style={{ padding: 'var(--space-4) var(--space-5)', textAlign: 'center', color: 'var(--color-success)', fontFamily: 'var(--font-family-display)' }}>{s.verifiedSolved}</td>
              <td style={{ padding: 'var(--space-4) var(--space-5)', textAlign: 'center', color: 'var(--color-text-secondary)', fontFamily: 'var(--font-family-display)' }}>{s.currentDay}</td>
              <td style={{ padding: 'var(--space-4) var(--space-5)', textAlign: 'center', color: 'var(--color-streak)', fontFamily: 'var(--font-family-display)' }}>{s.streak}</td>
              <td style={{ padding: 'var(--space-4) var(--space-5)', textAlign: 'center' }}>
                <span className="comic-badge" style={{
                  padding: 'var(--space-1) var(--space-4)',
                  fontSize: 'var(--font-size-sm)',
                  fontWeight: 700,
                  fontFamily: 'var(--font-family-primary)',
                  background: s.isOnPace ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                  color: s.isOnPace ? 'var(--color-success)' : 'var(--color-danger)',
                  border: '2px solid ' + (s.isOnPace ? 'var(--color-success)' : 'var(--color-danger)'),
                }}>
                  {s.isOnPace ? 'On pace' : 'Behind'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
