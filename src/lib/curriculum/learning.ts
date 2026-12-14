import type { SortedProblem } from '@/lib/types';

export function isProblemUnlocked(problem: Pick<SortedProblem, 'prerequisites'>, learned: Set<string>): boolean {
  return (problem.prerequisites ?? []).every(topic => learned.has(topic));
}

export function recommendProblems(
  problems: SortedProblem[],
  learned: Set<string>,
  progress: Record<string, { status: string }>,
  limit = 5,
): SortedProblem[] {
  const order = { Easy: 0, Medium: 1, Hard: 2 };
  return problems.filter(p => p.importance === 'Core' && isProblemUnlocked(p, learned) && progress[p.slug]?.status !== 'solved')
    .sort((a, b) => a.topicPosition - b.topicPosition || order[a.difficulty] - order[b.difficulty] || a.id - b.id)
    .slice(0, limit);
}
