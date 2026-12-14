// Java Placement OS — per-user data layer.
// Uses Neon when configured; otherwise mirrors state in localStorage
// (same fallback strategy as getLearnedTopics in db/index.ts).

import { client } from '@/lib/neon/client';
import type { JavaStatus } from '@/lib/curriculum/javaRoadmap';
import { REVISION_INTERVALS } from '@/lib/curriculum/javaRoadmap';

function isConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_NEON_DATA_API_URL;
  return !!url && !url.includes('your-project');
}

// ---- types ----

export interface JavaTopicProgressRecord {
  topicId: string;
  status: JavaStatus;
  confidence: number;
  actualHours: number;
  checklist: string[];
  startedAt: string | null; // ISO timestamp of first time the topic left "planned"
}

export type InterviewAnswerStatus = 'not_started' | 'needs_revision' | 'answered';

export interface InterviewProgressRecord {
  questionId: string;
  answerStatus: InterviewAnswerStatus;
  confidence: number;
  lastReviewed: string | null;
}

export interface RevisionRecord {
  id: string;
  topicId: string;
  stage: number; // 1:+1d 2:+3d 3:+7d 4:+14d 5:+30d
  scheduledFor: string; // YYYY-MM-DD
  completedAt: string | null;
}

export interface StudySessionInput {
  sessionDate: string; // YYYY-MM-DD
  topics: string[];
  target?: string;
  theoryDone: boolean;
  codingDone: boolean;
  problemsSolved: number;
  interviewQuestions: number;
  hours: number;
  confidence: number;
  notes?: string;
  mainMistake?: string;
}

export interface StudySessionRecord extends StudySessionInput {
  id: string;
}

const DEFAULT_TOPIC_PROGRESS: Omit<JavaTopicProgressRecord, 'topicId'> = {
  status: 'planned',
  confidence: 0,
  actualHours: 0,
  checklist: [],
  startedAt: null,
};

// ---- date helpers ----

export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDaysStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function diffDaysFromToday(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

// ---- localStorage fallback helpers ----

function lsGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

const lsTopicsKey = (userId: string) => `das_java_topics_${userId}`;
const lsRevisionsKey = (userId: string) => `das_java_revisions_${userId}`;
const lsInterviewKey = (userId: string) => `das_java_interview_${userId}`;
const lsSessionsKey = (userId: string) => `das_java_sessions_${userId}`;

// ---- Java topic progress ----

export async function fetchJavaTopicProgress(
  userId: string
): Promise<Record<string, JavaTopicProgressRecord>> {
  if (!isConfigured()) {
    return lsGet<Record<string, JavaTopicProgressRecord>>(lsTopicsKey(userId), {});
  }
  const { data, error } = await client
    .from('java_topic_progress')
    .select('*')
    .eq('user_id', userId);
  if (error) {
    console.error('fetchJavaTopicProgress error:', error);
    return {};
  }
  const map: Record<string, JavaTopicProgressRecord> = {};
  for (const r of data ?? []) {
    map[r.topic_id] = {
      topicId: r.topic_id,
      status: r.status,
      confidence: Number(r.confidence ?? 0),
      actualHours: Number(r.actual_hours ?? 0),
      checklist: r.checklist ?? [],
      startedAt: r.started_at ?? null,
    };
  }
  return map;
}

/**
 * Update one topic's progress. Side effects:
 * - first time leaving "planned": stamps startedAt and schedules spaced revisions (+1/+3/+7/+14/+30)
 * - moving back to "planned": deletes pending (uncompleted) future revisions
 */
export async function updateJavaTopic(
  userId: string,
  topicId: string,
  updates: Partial<Pick<JavaTopicProgressRecord, 'status' | 'confidence' | 'actualHours' | 'checklist'>>
): Promise<JavaTopicProgressRecord> {
  const all = await fetchJavaTopicProgress(userId);
  const current = all[topicId] ?? { topicId, ...DEFAULT_TOPIC_PROGRESS };

  const next: JavaTopicProgressRecord = {
    ...current,
    ...updates,
    topicId,
  };

  let justStarted = false;
  if (!current.startedAt && next.status !== 'planned') {
    next.startedAt = new Date().toISOString();
    justStarted = true;
  }
  if (next.status === 'planned') {
    next.startedAt = null;
  }

  if (!isConfigured()) {
    const store = { ...all, [topicId]: next };
    lsSet(lsTopicsKey(userId), store);
    if (next.status === 'planned') {
      await clearPendingRevisionsLocal(userId, topicId);
    } else if (justStarted) {
      await ensureRevisionsLocal(userId, topicId, next.startedAt!);
    }
    return next;
  }

  const payload: any = {
    user_id: userId,
    topic_id: topicId,
    status: next.status,
    confidence: next.confidence,
    actual_hours: next.actualHours,
    checklist: next.checklist,
    started_at: next.startedAt,
    updated_at: new Date().toISOString(),
  };
  const { error } = await client
    .from('java_topic_progress')
    .upsert(payload, { onConflict: 'user_id, topic_id' });
  if (error) throw new Error(`Failed to save topic progress: ${error.message}`);

  if (next.status === 'planned') {
    await clearPendingRevisions(userId, topicId);
  } else if (justStarted) {
    await ensureRevisions(userId, topicId, next.startedAt!);
  }
  return next;
}

// ---- Spaced revision schedule ----

export async function fetchRevisions(userId: string): Promise<RevisionRecord[]> {
  if (!isConfigured()) {
    return lsGet<RevisionRecord[]>(lsRevisionsKey(userId), []);
  }
  const { data, error } = await client
    .from('revisions')
    .select('*')
    .eq('user_id', userId)
    .order('scheduled_for', { ascending: true });
  if (error) {
    console.error('fetchRevisions error:', error);
    return [];
  }
  return (data ?? []).map((r: any) => ({
    id: r.id,
    topicId: r.topic_id,
    stage: Number(r.stage),
    scheduledFor: String(r.scheduled_for).slice(0, 10),
    completedAt: r.completed_at ?? null,
  }));
}

async function ensureRevisions(userId: string, topicId: string, startedAtIso: string): Promise<void> {
  const startDay = startedAtIso.slice(0, 10);
  const rows = REVISION_INTERVALS.map((days, i) => ({
    user_id: userId,
    topic_id: topicId,
    stage: i + 1,
    scheduled_for: addDaysStr(startDay, days),
  }));
  const { error } = await client.from('revisions').upsert(rows, {
    onConflict: 'user_id, topic_id, stage',
    ignoreDuplicates: false,
  });
  if (error) console.error('ensureRevisions error:', error);
}

async function clearPendingRevisions(userId: string, topicId: string): Promise<void> {
  const { error } = await client
    .from('revisions')
    .delete()
    .eq('user_id', userId)
    .eq('topic_id', topicId)
    .is('completed_at', null)
    .gte('scheduled_for', todayStr());
  if (error) console.error('clearPendingRevisions error:', error);
}

async function ensureRevisionsLocal(userId: string, topicId: string, startedAtIso: string): Promise<void> {
  const list = lsGet<RevisionRecord[]>(lsRevisionsKey(userId), []);
  const startDay = startedAtIso.slice(0, 10);
  const updated = [...list];
  REVISION_INTERVALS.forEach((days, i) => {
    const stage = i + 1;
    if (!updated.some((r) => r.topicId === topicId && r.stage === stage)) {
      updated.push({
        id: `${topicId}-s${stage}-${Date.now()}`,
        topicId,
        stage,
        scheduledFor: addDaysStr(startDay, days),
        completedAt: null,
      });
    }
  });
  lsSet(lsRevisionsKey(userId), updated);
}

async function clearPendingRevisionsLocal(userId: string, topicId: string): Promise<void> {
  const list = lsGet<RevisionRecord[]>(lsRevisionsKey(userId), []);
  const today = todayStr();
  lsSet(
    lsRevisionsKey(userId),
    list.filter((r) => !(r.topicId === topicId && !r.completedAt && r.scheduledFor >= today))
  );
}

/**
 * Adaptive spaced repetition (spec feature #8): completing a revision with a
 * self-rated performance score shifts the remaining schedule.
 *  - confidence <= 2 (weak):    next revision pulled to tomorrow, rest shifted back
 *  - confidence >= 4 (strong):  next revision pushed one interval further out
 *  - confidence 3 / undefined:  original schedule kept
 */
export async function completeRevision(
  userId: string,
  revisionId: string,
  performanceConfidence?: number
): Promise<void> {
  if (!isConfigured()) {
    const list = lsGet<RevisionRecord[]>(lsRevisionsKey(userId), []);
    const nowIso = new Date().toISOString();
    const target = list.find((r) => r.id === revisionId && !r.completedAt);
    let updated = list.map((r) => (r.id === revisionId ? { ...r, completedAt: nowIso } : r));
    if (target) {
      updated = applyAdaptiveShift(updated, target, performanceConfidence);
    }
    lsSet(lsRevisionsKey(userId), updated);
    return;
  }

  const list = await fetchRevisions(userId);
  const target = list.find((r) => r.id === revisionId && !r.completedAt);
  const { error } = await client
    .from('revisions')
    .update({ completed_at: new Date().toISOString() })
    .eq('id', revisionId)
    .eq('user_id', userId);
  if (error) throw new Error(`Failed to complete revision: ${error.message}`);

  if (!target) return;
  const shifted = applyAdaptiveShift(list.map((r) => ({ ...r })), target, performanceConfidence);
  const changed = shifted.filter((r) => {
    const before = list.find((x) => x.id === r.id);
    return !r.completedAt && before && before.scheduledFor !== r.scheduledFor;
  });
  for (const row of changed) {
    await client
      .from('revisions')
      .update({ scheduled_for: row.scheduledFor })
      .eq('id', row.id)
      .eq('user_id', userId);
  }
}

function applyAdaptiveShift(
  list: RevisionRecord[],
  target: RevisionRecord,
  performanceConfidence?: number
): RevisionRecord[] {
  if (performanceConfidence == null || performanceConfidence === 3) return list;

  const remaining = list
    .filter((r) => r.topicId === target.topicId && !r.completedAt && r.stage > target.stage)
    .sort((a, b) => a.stage - b.stage);
  if (remaining.length === 0) return list;

  const today = todayStr();
  let firstGap: number;
  if (performanceConfidence <= 2) {
    firstGap = 1;
  } else {
    const boostedStage = Math.min(remaining[0].stage + 1, REVISION_INTERVALS.length);
    firstGap = REVISION_INTERVALS[boostedStage - 1];
  }
  const newFirstDate = addDaysStr(today, firstGap);
  const deltaDays = diffDaysFromToday(newFirstDate) - diffDaysFromToday(remaining[0].scheduledFor);

  return list.map((r) => {
    if (remaining.some((x) => x.id === r.id)) {
      return { ...r, scheduledFor: addDaysStr(r.scheduledFor, deltaDays) };
    }
    return r;
  });
}

// ---- Interview question progress ----

export async function fetchInterviewProgress(
  userId: string
): Promise<Record<string, InterviewProgressRecord>> {
  if (!isConfigured()) {
    return lsGet<Record<string, InterviewProgressRecord>>(lsInterviewKey(userId), {});
  }
  const { data, error } = await client
    .from('interview_question_progress')
    .select('*')
    .eq('user_id', userId);
  if (error) {
    console.error('fetchInterviewProgress error:', error);
    return {};
  }
  const map: Record<string, InterviewProgressRecord> = {};
  for (const r of data ?? []) {
    map[r.question_id] = {
      questionId: r.question_id,
      answerStatus: r.answer_status,
      confidence: Number(r.confidence ?? 0),
      lastReviewed: r.last_reviewed ?? null,
    };
  }
  return map;
}

export async function updateInterviewQuestion(
  userId: string,
  questionId: string,
  updates: Partial<Pick<InterviewProgressRecord, 'answerStatus' | 'confidence'>>
): Promise<InterviewProgressRecord> {
  const all = await fetchInterviewProgress(userId);
  const current =
    all[questionId] ?? { questionId, answerStatus: 'not_started' as InterviewAnswerStatus, confidence: 0, lastReviewed: null };
  const next: InterviewProgressRecord = {
    ...current,
    ...updates,
    questionId,
    lastReviewed: new Date().toISOString(),
  };

  if (!isConfigured()) {
    lsSet(lsInterviewKey(userId), { ...all, [questionId]: next });
    return next;
  }

  const { error } = await client
    .from('interview_question_progress')
    .upsert(
      {
        user_id: userId,
        question_id: questionId,
        answer_status: next.answerStatus,
        confidence: next.confidence,
        last_reviewed: next.lastReviewed,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id, question_id' }
    );
  if (error) throw new Error(`Failed to save interview progress: ${error.message}`);
  return next;
}

// ---- Study sessions ----

export async function fetchStudySessions(userId: string, limit = 60): Promise<StudySessionRecord[]> {
  if (!isConfigured()) {
    const list = lsGet<StudySessionRecord[]>(lsSessionsKey(userId), []);
    return list.slice(0, limit);
  }
  const { data, error } = await client
    .from('study_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('session_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('fetchStudySessions error:', error);
    return [];
  }
  return (data ?? []).map((r: any) => ({
    id: r.id,
    sessionDate: String(r.session_date).slice(0, 10),
    topics: r.topics ?? [],
    target: r.target ?? undefined,
    theoryDone: !!r.theory_done,
    codingDone: !!r.coding_done,
    problemsSolved: Number(r.problems_solved ?? 0),
    interviewQuestions: Number(r.interview_questions ?? 0),
    hours: Number(r.hours ?? 0),
    confidence: Number(r.confidence ?? 0),
    notes: r.notes ?? undefined,
    mainMistake: r.main_mistake ?? undefined,
  }));
}

export async function createStudySession(
  userId: string,
  input: StudySessionInput
): Promise<StudySessionRecord> {
  if (!isConfigured()) {
    const list = lsGet<StudySessionRecord[]>(lsSessionsKey(userId), []);
    const record: StudySessionRecord = { id: `local-${Date.now()}`, ...input };
    lsSet(lsSessionsKey(userId), [record, ...list]);
    return record;
  }
  const { data, error } = await client
    .from('study_sessions')
    .insert({
      user_id: userId,
      session_date: input.sessionDate,
      topics: input.topics,
      target: input.target ?? null,
      theory_done: input.theoryDone,
      coding_done: input.codingDone,
      problems_solved: input.problemsSolved,
      interview_questions: input.interviewQuestions,
      hours: input.hours,
      confidence: input.confidence,
      notes: input.notes ?? null,
      main_mistake: input.mainMistake ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to save study session: ${error.message}`);
  return {
    id: data.id,
    sessionDate: String(data.session_date).slice(0, 10),
    topics: data.topics ?? [],
    target: data.target ?? undefined,
    theoryDone: !!data.theory_done,
    codingDone: !!data.coding_done,
    problemsSolved: Number(data.problems_solved ?? 0),
    interviewQuestions: Number(data.interview_questions ?? 0),
    hours: Number(data.hours ?? 0),
    confidence: Number(data.confidence ?? 0),
    notes: data.notes ?? undefined,
    mainMistake: data.main_mistake ?? undefined,
  };
}

export async function deleteStudySession(userId: string, sessionId: string): Promise<void> {
  if (!isConfigured()) {
    const list = lsGet<StudySessionRecord[]>(lsSessionsKey(userId), []);
    lsSet(lsSessionsKey(userId), list.filter((s) => s.id !== sessionId));
    return;
  }
  const { error } = await client
    .from('study_sessions')
    .delete()
    .eq('id', sessionId)
    .eq('user_id', userId);
  if (error) throw new Error(`Failed to delete study session: ${error.message}`);
}

// ---- Practice attempts ----

export interface PracticeAttemptInput {
  attemptDate: string; // YYYY-MM-DD
  topicId?: string; // roadmap topic
  dsaPattern?: string; // e.g. 'HashMap', 'Recursion'
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  problemTitle?: string;
  firstAttemptMin?: number;
  hintsUsed: number;
  solutionViewed: boolean;
  solved: boolean;
  retrySolved?: boolean | null;
  notes?: string;
}

export interface PracticeAttemptRecord extends PracticeAttemptInput {
  id: string;
}

export async function fetchPracticeAttempts(userId: string, limit = 500): Promise<PracticeAttemptRecord[]> {
  if (!isConfigured()) {
    return lsGet<PracticeAttemptRecord[]>(`das_java_attempts_${userId}`, []).slice(0, limit);
  }
  const { data, error } = await client
    .from('practice_attempts')
    .select('*')
    .eq('user_id', userId)
    .order('attempt_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('fetchPracticeAttempts error:', error);
    return [];
  }
  return (data ?? []).map((r: any) => ({
    id: r.id,
    attemptDate: String(r.attempt_date).slice(0, 10),
    topicId: r.topic_id ?? undefined,
    dsaPattern: r.dsa_pattern ?? undefined,
    difficulty: r.difficulty ?? undefined,
    problemTitle: r.problem_title ?? undefined,
    firstAttemptMin: r.first_attempt_min != null ? Number(r.first_attempt_min) : undefined,
    hintsUsed: Number(r.hints_used ?? 0),
    solutionViewed: !!r.solution_viewed,
    solved: !!r.solved,
    retrySolved: r.retry_solved ?? null,
    notes: r.notes ?? undefined,
  }));
}

export async function logPracticeAttempt(
  userId: string,
  input: PracticeAttemptInput
): Promise<PracticeAttemptRecord> {
  if (!isConfigured()) {
    const list = lsGet<PracticeAttemptRecord[]>(`das_java_attempts_${userId}`, []);
    const record: PracticeAttemptRecord = { id: `local-${Date.now()}`, ...input };
    lsSet(`das_java_attempts_${userId}`, [record, ...list]);
    return record;
  }
  const { data, error } = await client
    .from('practice_attempts')
    .insert({
      user_id: userId,
      attempt_date: input.attemptDate,
      topic_id: input.topicId ?? null,
      dsa_pattern: input.dsaPattern ?? null,
      difficulty: input.difficulty ?? null,
      problem_title: input.problemTitle ?? null,
      first_attempt_min: input.firstAttemptMin ?? null,
      hints_used: input.hintsUsed,
      solution_viewed: input.solutionViewed,
      solved: input.solved,
      retry_solved: input.retrySolved ?? null,
      notes: input.notes ?? null,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to log attempt: ${error.message}`);
  return {
    id: data.id,
    attemptDate: String(data.attempt_date).slice(0, 10),
    topicId: data.topic_id ?? undefined,
    dsaPattern: data.dsa_pattern ?? undefined,
    difficulty: data.difficulty ?? undefined,
    problemTitle: data.problem_title ?? undefined,
    firstAttemptMin: data.first_attempt_min != null ? Number(data.first_attempt_min) : undefined,
    hintsUsed: Number(data.hints_used ?? 0),
    solutionViewed: !!data.solution_viewed,
    solved: !!data.solved,
    retrySolved: data.retry_solved ?? null,
    notes: data.notes ?? undefined,
  };
}
