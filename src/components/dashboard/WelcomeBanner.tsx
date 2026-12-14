'use client';

import { useState, useEffect } from 'react';
import ScrollReveal from '@/components/ui/ScrollReveal';

const quotes = [
  '"Consistency compounds."',
  '"Small steps every day."',
  '"Master the basics, ace the rest."',
  '"Code daily, grow daily."',
  '"The only way to learn is by doing."',
];

export default function WelcomeBanner({ name }: { name: string }) {
  const [mounted, setMounted] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [quote, setQuote] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening');
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);
    setMounted(true);
  }, []);

  return (
    <ScrollReveal>
      <div
        className="comic-card"
        style={{
          padding: 'var(--space-6) var(--space-6)',
          background: 'var(--color-hero-gradient)',
          border: '3px solid var(--color-border-dark)',
          borderRadius: 'var(--radius-card)',
          boxShadow: 'var(--shadow-2)',
          marginBottom: 'var(--space-7)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* comic dot accents */}
        <div
          aria-hidden
          className="animate-float"
          style={{
            position: 'absolute',
            top: -30,
            right: -30,
            width: 160,
            height: 160,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.35)',
            border: '3px solid var(--color-border-dark)',
            pointerEvents: 'none',
          }}
        />
        <div
          aria-hidden
          style={{
            position: 'absolute',
            bottom: -20,
            right: 90,
            width: 60,
            height: 60,
            borderRadius: '50%',
            background: 'rgba(242,62,52,0.18)',
            border: '3px solid var(--color-border-dark)',
            pointerEvents: 'none',
          }}
        />

        {mounted && (
          <div style={{ position: 'relative', zIndex: 1, maxWidth: '80%' }}>
            <span className="comic-badge comic-badge--streak" style={{ marginBottom: 'var(--space-3)' }}>
              <span role="img" aria-label="flame">&#x1F525;</span> {greeting}
            </span>
            <h1
              style={{
                fontSize: 'var(--font-size-section)',
                fontWeight: 700,
                margin: 'var(--space-2) 0 0',
                color: 'var(--color-text-primary)',
                fontFamily: 'var(--font-family-display)',
                lineHeight: 'var(--line-height-tight)',
              }}
            >
              Welcome back, {name}! <span role="img" aria-label="wizard">&#x1F9D9;</span>
            </h1>
            <p
              style={{
                fontSize: 'var(--font-size-lg)',
                color: 'var(--color-text-primary)',
                margin: 'var(--space-3) 0 0',
                fontStyle: 'italic',
                fontFamily: 'var(--font-family-primary)',
                fontWeight: 700,
              }}
            >
              Today&apos;s mission: keep the streak alive. {quote}
            </p>

          </div>
        )}
      </div>
    </ScrollReveal>
  );
}
