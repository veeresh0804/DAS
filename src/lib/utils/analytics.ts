import { UserProgressRecord } from '@/lib/types';

export function getCurrentDay(startDate?: string | null): number {
  if (!startDate) return 1;
  const start = new Date(startDate);
  if (isNaN(start.getTime())) return 1;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  start.setHours(0, 0, 0, 0);
  const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.min(Math.max(diff + 1, 1), 45);
}

export function getDayProblems(dayNumber: number): {
  newProblems: { problemId: string; topic: string; difficulty: string }[];
  reviewProblems: { problemId: string; topic: string; difficulty: string }[];
} {
  const MAX_DAY = 45;
  const day = Math.min(Math.max(dayNumber, 1), MAX_DAY);
  const problemsPerDay = 88;
  const startIdx = (day - 1) * problemsPerDay;
  const endIdx = Math.min(startIdx + problemsPerDay, 3977);
  const newProblems = Array.from({ length: Math.min(problemsPerDay, endIdx - startIdx) }, (_, i) => ({
    problemId: `problem-${startIdx + i + 1}`,
    topic: 'Mixed',
    difficulty: 'Medium',
  }));
  const reviewProblems = day > 1
    ? Array.from({ length: Math.min(5, day) }, (_, i) => ({
        problemId: `problem-${startIdx - (i + 1) * 3}`,
        topic: 'Review',
        difficulty: 'Easy',
      }))
    : [];
  return { newProblems, reviewProblems };
}

export function getTopicMastery(
  solvedProblemIds: string[],
  totalProblemsByTopic: Record<string, number>
): { topicId: string; topicName: string; solved: number; total: number; percentage: number }[] {
  const solvedSet = new Set(solvedProblemIds);
  return Object.entries(totalProblemsByTopic).map(([topicId, total]) => {
    let solved = 0;
    for (let i = 1; i <= total; i++) {
      if (solvedSet.has(`${topicId}-${i}`)) solved++;
    }
    return {
      topicId,
      topicName: topicId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      solved,
      total,
      percentage: total > 0 ? Math.round((solved / total) * 100) : 0,
    };
  });
}
