export function calculateStreak(
  solvedDates: string[],
  referenceDate: Date = new Date()
): { current: number; longest: number } {
  const sorted = [...new Set(solvedDates.map((d) => d.split('T')[0]))].sort();

  if (sorted.length === 0) return { current: 0, longest: 0 };

  let longest = 1;
  let currentRun = 1;

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
    if (diff === 1) {
      currentRun++;
      longest = Math.max(longest, currentRun);
    } else if (diff > 1) {
      currentRun = 1;
    }
  }

  const today = referenceDate.toISOString().split('T')[0];
  const lastSolved = sorted[sorted.length - 1];
  const daysSinceLast = Math.round(
    (new Date(today).getTime() - new Date(lastSolved).getTime()) / (1000 * 60 * 60 * 24)
  );

  let current = 0;
  if (daysSinceLast <= 1) {
    current = currentRun;
  }

  return { current, longest };
}
