'use client';

import { UserProgressRecord } from '@/lib/types';
import { APP_CONFIG } from '@/lib/config';

const PROGRESS_KEY = 'das_progress';
const BOOKMARKS_KEY = 'das_bookmarks';
const SETTINGS_KEY = 'das_settings';
const PROFILE_KEY = 'das_profile';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

const dataApiUrl = process.env.NEXT_PUBLIC_NEON_DATA_API_URL;
const isNeonConfigured = () => !!dataApiUrl && !dataApiUrl.includes('your-project');

async function db() {
  if (!isNeonConfigured()) return null;
  return import('@/lib/db/index');
}

export async function getProgress(userId: string): Promise<UserProgressRecord[]> {
  const d = await db();
  if (d) return d.fetchProgress(userId);
  return read<UserProgressRecord[]>(`${PROGRESS_KEY}_${userId}`, []);
}

export function saveProgress(userId: string, records: UserProgressRecord[]): void {
  write(`${PROGRESS_KEY}_${userId}`, records);
}

export async function updateProblemStatus(
  userId: string,
  problemId: string,
  status: 'solved' | 'none',
  verification?: 'verified' | 'manual'
): Promise<UserProgressRecord[]> {
  const d = await db();
  if (d) {
    try {
      await d.saveProgressToDb(userId, problemId, status, verification ?? 'pending');
    } catch (err) {
      console.error(err);
      throw err;
    }
    return d.fetchProgress(userId);
  }
  const records = await getProgress(userId);
  const idx = records.findIndex((r) => r.problemId === problemId);
  const record: UserProgressRecord = {
    problemId,
    status,
    verification: verification ?? 'pending',
    solvedAt: status === 'solved' ? new Date().toISOString().slice(0, 10) : undefined,
  };
  if (idx >= 0) records[idx] = record;
  else records.push(record);
  saveProgress(userId, records);
  return records;
}

export async function getSolvedDates(userId?: string, year?: number): Promise<Record<string, number>> {
  const d = await db();
  if (!userId) return {};
  if (d) return d.fetchSolvedDates(userId);
  const progress = await getProgress(userId);
  const dates: Record<string, number> = {};
  const y = year ?? new Date().getFullYear();
  for (const p of progress) {
    if (p.status === 'solved' && p.solvedAt) {
      const dt = p.solvedAt.slice(0, 10);
      if (dt.startsWith(String(y))) dates[dt] = (dates[dt] ?? 0) + 1;
    }
  }
  return dates;
}

export async function getBookmarks(userId: string): Promise<string[]> {
  const d = await db();
  if (d) return d.fetchBookmarks(userId);
  return read<string[]>(`${BOOKMARKS_KEY}_${userId}`, []);
}

export async function toggleBookmark(userId: string, problemId: string): Promise<string[]> {
  const d = await db();
  if (d) return d.toggleBookmarkInDb(userId, problemId);
  const bookmarks = read<string[]>(`${BOOKMARKS_KEY}_${userId}`, []);
  const idx = bookmarks.indexOf(problemId);
  if (idx >= 0) bookmarks.splice(idx, 1);
  else bookmarks.push(problemId);
  write(`${BOOKMARKS_KEY}_${userId}`, bookmarks);
  return [...bookmarks];
}

export function getSettings(userId: string): { decayDays: number; dailyTarget: number } {
  return read(`${SETTINGS_KEY}_${userId}`, { decayDays: 7, dailyTarget: 5 });
}

export function saveSettings(userId: string, settings: { decayDays: number; dailyTarget: number }): void {
  write(`${SETTINGS_KEY}_${userId}`, settings);
}

export function getStoredProfile(userId: string): { name: string; leetcodeUsername: string } | null {
  return read(`${PROFILE_KEY}_${userId}`, null);
}

export function saveStoredProfile(userId: string, profile: { name: string; leetcodeUsername: string }): void {
  write(`${PROFILE_KEY}_${userId}`, profile);
}

// Difficulty cache populated from leetcode_problems
let difficultyCache: Record<string, string> | null = null;

export async function loadDifficultyCache(): Promise<Record<string, string>> {
  if (difficultyCache) return difficultyCache;
  const d = await db();
  if (d) {
    const map = await d.fetchDifficultyMap();
    difficultyCache = map;
    return map;
  }
  return {};
}

export async function getDifficulty(problemId: string): Promise<string> {
  if (!difficultyCache) await loadDifficultyCache();
  const slug = problemId.startsWith('leetcode:') ? problemId.slice(9) : problemId;
  return difficultyCache?.[slug] ?? 'Easy';
}

export function getDifficultySync(problemId: string): string {
  if (!difficultyCache) return 'Easy';
  const slug = problemId.startsWith('leetcode:') ? problemId.slice(9) : problemId;
  return difficultyCache[slug] ?? 'Easy';
}

const XP_MAP = APP_CONFIG.XP_MAP;

export async function calculateXp(solvedRecords: UserProgressRecord[]): Promise<number> {
  let totalXp = 0;
  for (const rec of solvedRecords) {
    if (rec.status !== 'solved') continue;
    const diff = await getDifficulty(rec.problemId);
    totalXp += XP_MAP[diff] || 15;
  }
  return totalXp;
}

export async function getXp(userId: string): Promise<number> {
  const progress = read<UserProgressRecord[]>(`${PROGRESS_KEY}_${userId}`, []);
  return calculateXp(progress);
}

export async function getDifficultyBreakdown(
  solvedRecords: { problemId: string }[]
): Promise<{ easy: number; medium: number; hard: number }> {
  let easy = 0, medium = 0, hard = 0;
  for (const rec of solvedRecords) {
    const diff = await getDifficulty(rec.problemId);
    if (diff === 'Easy') easy++;
    else if (diff === 'Medium') medium++;
    else if (diff === 'Hard') hard++;
  }
  return { easy, medium, hard };
}

export function getStreakData(solvedDates: Record<string, number>): { current: number; longest: number } {
  const dates = Object.keys(solvedDates).sort();
  if (dates.length === 0) return { current: 0, longest: 0 };

  let longest = 1;
  let currentRun = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const diff = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
    if (diff === 1) {
      currentRun++;
      longest = Math.max(longest, currentRun);
    } else if (diff > 1) {
      currentRun = 1;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const lastSolved = dates[dates.length - 1];
  const daysSinceLast = Math.round(
    (new Date(today).getTime() - new Date(lastSolved).getTime()) / (1000 * 60 * 60 * 24)
  );
  const current = daysSinceLast <= 1 ? currentRun : 0;

  return { current, longest };
}

export function computeDecayFlags(
  solvedRecords: UserProgressRecord[],
  thresholdDays: number = 7
): { topicId: string; topicName: string; daysSinceLastTouch: number }[] {
  const topicLastSeen: Record<string, string> = {};
  for (const rec of solvedRecords) {
    if (rec.status !== 'solved' || !rec.solvedAt) continue;
    const topic = rec.problemId.replace(/-\d+$/, '').replace(/^leetcode:/, '');
    const dateStr = rec.solvedAt.slice(0, 10);
    if (!topicLastSeen[topic] || dateStr > topicLastSeen[topic]) {
      topicLastSeen[topic] = dateStr;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const flags: { topicId: string; topicName: string; daysSinceLastTouch: number }[] = [];

  for (const [topicId, lastDate] of Object.entries(topicLastSeen)) {
    const diff = Math.round(
      (new Date(today).getTime() - new Date(lastDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff >= thresholdDays) {
      flags.push({
        topicId,
        topicName: topicId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        daysSinceLastTouch: diff,
      });
    }
  }

  return flags.sort((a, b) => b.daysSinceLastTouch - a.daysSinceLastTouch);
}

export function computeWeeklyStats(
  solvedRecords: UserProgressRecord[]
): { solvedCount: number; accuracy: number; consistency: number } {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const weekSolved = solvedRecords.filter((r) => {
    if (r.status !== 'solved' || !r.solvedAt) return false;
    const d = new Date(r.solvedAt);
    return d >= weekAgo && d <= today;
  });

  const verified = weekSolved.filter((r) => r.verification === 'verified').length;
  const total = weekSolved.length;

  const daysActive = new Set(
    solvedRecords
      .filter((r) => r.status === 'solved' && r.solvedAt)
      .map((r) => r.solvedAt!.slice(0, 10))
  ).size;

  return {
    solvedCount: total,
    accuracy: total > 0 ? Math.round((verified / total) * 100) : 0,
    consistency: Math.min(Math.round((daysActive / APP_CONFIG.PROGRAM_DAYS) * 100), 100),
  };
}

export function computeAchievements(
  solvedRecords: UserProgressRecord[]
): { id: string; label: string; emoji: string; earned: boolean }[] {
  const solvedCount = solvedRecords.filter((r) => r.status === 'solved').length;
  const verifiedCount = solvedRecords.filter((r) => r.verification === 'verified').length;
  const dates = new Set(solvedRecords.filter((r) => r.status === 'solved' && r.solvedAt).map((r) => r.solvedAt!.slice(0, 10)));
  const { current } = getStreakData(Object.fromEntries(Array.from(dates).map((d) => [d, 1])));

  return [
    { id: 'first', label: 'First Blood', emoji: '🏅', earned: solvedCount >= 1 },
    { id: 'five', label: '5 Problems', emoji: '⭐', earned: solvedCount >= 5 },
    { id: 'ten', label: '10 Problems', emoji: '🌟', earned: solvedCount >= 10 },
    { id: 'twentyfive', label: '25 Problems', emoji: '💪', earned: solvedCount >= 25 },
    { id: 'fifty', label: '50 Problems', emoji: '🏆', earned: solvedCount >= 50 },
    { id: 'streak3', label: '3-Day Streak', emoji: '🔥', earned: current >= 3 },
    { id: 'streak7', label: '7-Day Streak', emoji: '⚡', earned: current >= 7 },
    { id: 'verified', label: 'Verified Solver', emoji: '🛡️', earned: verifiedCount >= 3 },
    { id: 'master', label: 'Topic Master', emoji: '👑', earned: solvedCount >= 100 },
  ];
}

// ---- Level System ----
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function getLevel(xp: number): { level: number; currentXp: number; nextXp: number; progress: number } {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) {
    level++;
  }
  const currentXp = xp - xpForLevel(level);
  const nextXp = xpForLevel(level + 1) - xpForLevel(level);
  const progress = nextXp > 0 ? Math.min(Math.round((currentXp / nextXp) * 100), 100) : 100;
  return { level, currentXp, nextXp, progress };
}

export const LEVEL_TITLES: Record<number, string> = {
  1: 'Novice Coder',
  2: 'Apprentice',
  3: 'Journeyman',
  4: 'Problem Solver',
  5: 'Algorithm Adept',
  6: 'Data Structure Specialist',
  7: 'Code Warrior',
  8: 'DSA Master',
  9: 'Algorithm Grandmaster',
  10: 'Legendary Ninja',
};

export function getLevelTitle(level: number): string {
  return LEVEL_TITLES[level] || `Level ${level}`;
}

export async function resetAllProgress(userId: string): Promise<void> {
  const d = await db();
  if (d) {
    const { client } = await import('@/lib/neon/client');
    const {error} = await client.rpc('reset_learning_progress');
    if (error) throw new Error('Could not reset learning progress: ' + error.message);
  }
  if (typeof window === 'undefined') return;
  const progress = read<UserProgressRecord[]>(PROGRESS_KEY + '_' + userId, []);
  write(PROGRESS_KEY + '_' + userId, progress.filter(p => p.verification === 'verified'));
  for (const key of ['das_learned_topics_', 'das_java_topics_', 'das_java_revisions_', 'das_java_interview_', 'das_java_sessions_', 'das_java_attempts_', 'das_sandbox_explained_']) {
    localStorage.removeItem(key + userId);
  }
}

// ---- LeetCode Problems Storage ----

export async function getLeetcodeProblems(options?: {
  search?: string;
  difficulty?: string;
  topic?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ data: any[]; total: number }> {
  const d = await db();
  if (d) return d.fetchLeetcodeProblems(options);
  return { data: [], total: 0 };
}

export async function getLeetcodeProblemBySlug(slug: string): Promise<any | null> {
  const d = await db();
  if (d) return d.fetchLeetcodeProblemBySlug(slug);
  return null;
}

export async function updateLeetcodeProblemStatus(
  userId: string,
  problemSlug: string,
  status: 'solved' | 'none',
  verification?: 'verified' | 'manual',
  submissionUrl?: string
): Promise<void> {
  const d = await db();
  if (d) {
    await d.saveProgressToDb(userId, `leetcode:${problemSlug}`, status, verification ?? 'pending', submissionUrl);
    return;
  }
  const records = read<UserProgressRecord[]>(`${PROGRESS_KEY}_${userId}`, []);
  const idx = records.findIndex((r) => r.problemId === `leetcode:${problemSlug}`);
  const record: UserProgressRecord = {
    problemId: `leetcode:${problemSlug}`,
    status,
    verification: verification ?? 'pending',
    submissionUrl,
    solvedAt: status === 'solved' ? new Date().toISOString().slice(0, 10) : undefined,
  };
  if (idx >= 0) records[idx] = record;
  else records.push(record);
  saveProgress(userId, records);
}
