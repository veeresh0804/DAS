export function positiveInteger(value: string | null, fallback: number, max: number): number {
  if (value === null) return fallback;
  if (!/^\d+$/.test(value)) throw new Error('Pagination values must be positive integers');
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) throw new Error('Pagination values must be positive integers');
  return Math.min(number, max);
}

export function safeRedirectPath(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u0020]/.test(value)) return '/dashboard';
  return value;
}

export function isSubmissionUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https:\/\/leetcode\.com\/submissions\/detail\/\d+\/?$/.test(value);
}
