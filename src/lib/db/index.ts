import { fetchAllRows } from './paginate';
import { client } from '@/lib/neon/client';
import type { UserProgressRecord, StudentUser } from '@/lib/types';
import {
  updateProblemStatus as mockUpdateStatus,
  getBookmarks as getMockBookmarks,
  toggleBookmark as mockToggleBookmark,
  getSettings,
  saveSettings,
  getStoredProfile,
  saveStoredProfile,
  resetAllProgress,
} from '@/lib/storage';

function isConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_NEON_DATA_API_URL;
  return !!url && !url.includes('your-project');
}

// ---- USERS ----
export async function fetchProfile(userId: string): Promise<StudentUser | null> {
  if (!isConfigured()) return null;
  const { data } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return data as StudentUser | null;
}

export async function updateProfile(userId: string, updates: Partial<StudentUser>): Promise<void> {
  if (!isConfigured()) return;
  await client.from('profiles').update(updates).eq('id', userId);
}

// ---- PROGRESS ----
export async function fetchProgress(userId: string): Promise<UserProgressRecord[]> {
  if (!isConfigured()) return [];
  const data = await fetchAllRows<any>((from, to) => client.from('user_progress').select('*').eq('user_id', userId).order('id').range(from, to));
  if (!data || data.length === 0) return [];
  return data.map((r: any) => ({
    problemId: r.problem_id,
    status: r.status,
    verification: r.verification,
    submissionUrl: r.submission_url,
    solvedAt: r.solved_at?.slice(0, 10),
  }));
}

export async function saveProgressToDb(
  userId: string,
  problemId: string,
  status: string,
  verification: string,
  submissionUrl?: string
): Promise<void> {
  if (!isConfigured()) {
    mockUpdateStatus(userId, problemId, status as any, verification as any);
    return;
  }
  const payload: any = {
    user_id: userId,
    problem_id: problemId,
    status: status === 'none' ? 'pending' : status,
    verification,
    solved_at: status === 'solved' ? new Date().toISOString() : null,
  };
  if (submissionUrl !== undefined) payload.submission_url = submissionUrl;

  const { error } = await client.from('user_progress').upsert(payload, { onConflict: 'user_id, problem_id' });
  if (error) {
    console.error('Progress save error:', error);
    throw new Error(error.message);
  }
}

// ---- LeetCode Problems ----

export async function fetchLeetcodeProblems(options?: {
  search?: string;
  difficulty?: string;
  topic?: string;
  tag?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ data: any[]; total: number }> {
  if (!isConfigured()) return { data: [], total: 0 };

  const page = options?.page ?? 1;
  const pageSize = options?.pageSize ?? 50;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('leetcode_problems')
    .select('*', { count: 'exact' });

  if (options?.difficulty) {
    query = query.eq('difficulty', options.difficulty);
  }
  if (options?.topic) {
    query = query.contains('topics', [options.topic]);
  }
  if (options?.tag) {
    query = query.contains('tags', [options.tag]);
  }
  if (options?.search) {
    query = query.ilike('title', `%${options.search}%`);
  }

  query = query.order('leetcode_id', { ascending: true }).range(from, to);

  const { data, count, error } = await query;
  if (error) {
    console.error('fetchLeetcodeProblems error:', error);
    return { data: [], total: 0 };
  }

  return { data: data ?? [], total: count ?? 0 };
}

export async function fetchLeetcodeProblemBySlug(slug: string): Promise<any | null> {
  if (!isConfigured()) return null;
  const { data } = await client
    .from('leetcode_problems')
    .select('*')
    .eq('slug', slug)
    .single();
  return data ?? null;
}

export async function updateLeetcodeProblemTags(problemId: number, tags: string[]): Promise<void> {
  if (!isConfigured()) return;
  await client.from('leetcode_problems').update({ tags }).eq('id', problemId);
}

export async function fetchDifficultyMap(): Promise<Record<string, string>> {
  if (!isConfigured()) return {};
  const data = await fetchAllRows<{slug: string; difficulty: string}>((from, to) => client.from('leetcode_problems').select('slug, difficulty').order('id').range(from, to));
  const map: Record<string, string> = {};
  for (const r of data ?? []) {
    map[r.slug] = r.difficulty;
  }
  return map;
}

export async function fetchSolvedDates(userId: string): Promise<Record<string, number>> {
  if (!isConfigured()) {
    const { getSolvedDates } = await import('@/lib/storage');
    return getSolvedDates(userId);
  }
  const data = await fetchAllRows<{solved_at: string}>((from,to) => client.from('user_progress').select('solved_at').eq('user_id',userId).eq('status','solved').not('solved_at','is',null).order('id').range(from,to));
  const dates: Record<string, number> = {};
  for (const r of data ?? []) {
    const d = r.solved_at.slice(0, 10);
    dates[d] = (dates[d] ?? 0) + 1;
  }
  return dates;
}

// ---- BOOKMARKS ----
export async function fetchBookmarks(userId: string): Promise<string[]> {
  if (!isConfigured()) return getMockBookmarks(userId);
  const { data } = await client
    .from('bookmarks')
    .select('problem_id')
    .eq('user_id', userId);
  return (data ?? []).map((r: any) => r.problem_id);
}

export async function toggleBookmarkInDb(userId: string, problemId: string): Promise<string[]> {
  if (!isConfigured()) return mockToggleBookmark(userId, problemId);
  const existing = await client
    .from('bookmarks')
    .select('id')
    .eq('user_id', userId)
    .eq('problem_id', problemId)
    .maybeSingle();
  if (existing.data) {
    await client.from('bookmarks').delete().eq('id', existing.data.id);
  } else {
    await client.from('bookmarks').insert({ user_id: userId, problem_id: problemId });
  }
  return fetchBookmarks(userId);
}

// ---- STATS ----
export async function fetchAdminStats() {
  if (!isConfigured()) return null;
  const [profiles, progress] = await Promise.all([
    client.from('profiles').select('id, name, role, start_date'),
    client.from('user_progress').select('user_id, status, verification'),
  ]);
  return { profiles: profiles.data ?? [], progress: progress.data ?? [] };
}

// ---- LEARNED TOPICS ----
export async function getLearnedTopics(userId: string): Promise<string[]> {
  if (!isConfigured()) {
    const raw = localStorage.getItem(`das_learned_topics_${userId}`);
    return raw ? JSON.parse(raw) : [];
  }
  const { data, error } = await client
    .from('profiles')
    .select('learned_topics')
    .eq('id', userId)
    .single();
  if (error) throw new Error('Could not load learned topics: ' + error.message);
  if (!data) throw new Error('Profile not found');
  return data.learned_topics ?? [];
}

export async function toggleLearnedTopic(
  userId: string,
  topic: string,
  learned: boolean
): Promise<string[]> {
  if (isConfigured()) {
    const { data, error } = await client.rpc('set_learned_topic', { topic, learned });
    if (error) throw new Error(error.message);
    return data ?? [];
  }
  const current = await getLearnedTopics(userId);
  const updated = learned
    ? [...new Set([...current, topic])]
    : current.filter((t) => t !== topic);

  if (!isConfigured()) {
    localStorage.setItem(`das_learned_topics_${userId}`, JSON.stringify(updated));
    return updated;
  }
  return updated;
}

// ---- SETTINGS / PROFILE (always use localStorage for now) ----
export { getSettings, saveSettings, getStoredProfile, saveStoredProfile, resetAllProgress };

// ---- JAVA PLACEMENT OS ----
export {
  fetchJavaTopicProgress,
  updateJavaTopic,
  fetchRevisions,
  completeRevision,
  fetchInterviewProgress,
  updateInterviewQuestion,
  fetchStudySessions,
  createStudySession,
  deleteStudySession,
} from './java';
export type {
  JavaTopicProgressRecord,
  InterviewProgressRecord,
  InterviewAnswerStatus,
  RevisionRecord,
  StudySessionRecord,
  StudySessionInput,
} from './java';
