// Java Placement OS — intelligence layer (V2).
// Pure functions: readiness score, weakness detection, confidence mismatches,
// skill growth velocity, learning DNA, adaptive revision helpers, study planner.
// "Skill is measured by demonstrated ability, not completed content."

import type {
  JavaTopicProgressRecord,
  InterviewProgressRecord,
  RevisionRecord,
  StudySessionRecord,
  PracticeAttemptRecord,
} from '@/lib/db/java';
import { todayStr } from '@/lib/db/java';
import {
  JAVA_ROADMAP_TOPICS,
  MODULE_ORDER,
  JAVA_STATUSES,
  getJavaTopic,
} from '@/lib/curriculum/javaRoadmap';
import type { JavaModule } from '@/lib/curriculum/javaRoadmap';

// ---- status → knowledge percent ----

const STATUS_KNOWLEDGE_PCT: Record<string, number> = {
  planned: 0,
  learning: 25,
  implementing: 40,
  practicing: 60,
  revising: 75,
  interview_ready: 90,
  mastered: 100,
};

const PRIORITY_WEIGHT: Record<string, number> = { High: 1, Medium: 0.7, Low: 0.4 };

export interface ModuleScore {
  module: JavaModule;
  pct: number;
  totalTopics: number;
  startedTopics: number;
}

export function computeModuleScores(
  progress: Record<string, JavaTopicProgressRecord>
): ModuleScore[] {
  return MODULE_ORDER.map((module) => {
    const topics = JAVA_ROADMAP_TOPICS.filter((t) => t.module === module);
    let weighted = 0;
    let weightSum = 0;
    let started = 0;
    for (const t of topics) {
      const w = PRIORITY_WEIGHT[t.priority] ?? 0.5;
      const rec = progress[t.id];
      weighted += (STATUS_KNOWLEDGE_PCT[rec?.status ?? 'planned'] ?? 0) * w;
      weightSum += w;
      if (rec && rec.status !== 'planned') started += 1;
    }
    return {
      module,
      pct: weightSum > 0 ? Math.round(weighted / weightSum) : 0,
      totalTopics: topics.length,
      startedTopics: started,
    };
  });
}

// ---- accuracy helpers ----

/** An attempt counts as a demonstrated solve only if solved without viewing the solution. */
function isIndependentSolve(a: PracticeAttemptRecord): boolean {
  return a.solved && !a.solutionViewed;
}

export interface TopicAccuracy {
  key: string; // topicId or dsa pattern
  label: string;
  total: number;
  independentSolves: number;
  accuracyPct: number; // independent solves / total
  selfConfidence: number;
}

export function accuracyByTopic(
  attempts: PracticeAttemptRecord[],
  progress: Record<string, JavaTopicProgressRecord>
): TopicAccuracy[] {
  const groups = new Map<
    string,
    { label: string; total: number; solved: number; confidence: number }
  >();

  for (const a of attempts) {
    const key = a.topicId || a.dsaPattern || 'unsorted';
    if (!groups.has(key)) {
      const topic = a.topicId ? getJavaTopic(a.topicId) : undefined;
      groups.set(key, {
        label: topic?.title ?? a.dsaPattern ?? 'Unsorted practice',
        total: 0,
        solved: 0,
        confidence: progress[a.topicId ?? '']?.confidence ?? 0,
      });
    }
    const g = groups.get(key)!;
    g.total += 1;
    if (isIndependentSolve(a)) g.solved += 1;
    if (a.topicId && progress[a.topicId]) g.confidence = progress[a.topicId].confidence;
  }

  return [...groups.entries()]
    .filter(([, g]) => g.total >= 4) // need enough signal
    .map(([key, g]) => ({
      key,
      label: g.label,
      total: g.total,
      independentSolves: g.solved,
      accuracyPct: Math.round((g.solved / g.total) * 100),
      selfConfidence: g.confidence,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct);
}

// ---- weakness detection + confidence mismatch (features #2, #3) ----

export type WeakArea = TopicAccuracy;

export function detectWeakAreas(
  attempts: PracticeAttemptRecord[],
  progress: Record<string, JavaTopicProgressRecord>
): WeakArea[] {
  return accuracyByTopic(attempts, progress).filter((t) => t.accuracyPct < 65);
}

export interface ConfidenceMismatch extends TopicAccuracy {
  severity: 'high' | 'medium';
}

export function detectConfidenceMismatches(
  attempts: PracticeAttemptRecord[],
  progress: Record<string, JavaTopicProgressRecord>
): ConfidenceMismatch[] {
  return accuracyByTopic(attempts, progress)
    .filter((t) => t.selfConfidence >= 4 && t.accuracyPct < 70)
    .map((t) => ({
      ...t,
      severity: t.accuracyPct < 55 ? ('high' as const) : ('medium' as const),
    }));
}

// ---- skill growth velocity (feature #6) ----

export interface VelocityEntry {
  key: string;
  label: string;
  earlyPct: number;
  recentPct: number;
  deltaPp: number;
  totalAttempts: number;
  weekly: { label: string; pct: number }[];
}

function weekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const jan1 = new Date(dt.getFullYear(), 0, 1);
  const week = Math.ceil(((dt.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
  return `${dt.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function computeGrowthVelocity(attempts: PracticeAttemptRecord[]): VelocityEntry[] {
  const byTopic = new Map<string, PracticeAttemptRecord[]>();
  for (const a of attempts) {
    const key = a.topicId || a.dsaPattern || 'unsorted';
    if (!byTopic.has(key)) byTopic.set(key, []);
    byTopic.get(key)!.push(a);
  }

  const entries: VelocityEntry[] = [];
  for (const [key, list] of byTopic) {
    if (list.length < 6) continue;
    const sorted = [...list].sort((x, y) => x.attemptDate.localeCompare(y.attemptDate));
    const half = Math.floor(sorted.length / 2);
    const early = sorted.slice(0, half);
    const recent = sorted.slice(half);
    const pctOf = (arr: PracticeAttemptRecord[]) =>
      arr.length === 0 ? 0 : Math.round((arr.filter(isIndependentSolve).length / arr.length) * 100);

    // weekly buckets for the mini trend
    const weekMap = new Map<string, { total: number; solved: number }>();
    for (const a of sorted) {
      const wk = weekKey(a.attemptDate);
      if (!weekMap.has(wk)) weekMap.set(wk, { total: 0, solved: 0 });
      const w = weekMap.get(wk)!;
      w.total += 1;
      if (isIndependentSolve(a)) w.solved += 1;
    }
    const weekly = [...weekMap.entries()].map(([label, w]) => ({
      label,
      pct: Math.round((w.solved / w.total) * 100),
    }));

    entries.push({
      key,
      label: getJavaTopic(key)?.title ?? key,
      earlyPct: pctOf(early),
      recentPct: pctOf(recent),
      deltaPp: pctOf(recent) - pctOf(early),
      totalAttempts: sorted.length,
      weekly,
    });
  }
  return entries.sort((a, b) => b.deltaPp - a.deltaPp);
}

// ---- learning DNA (feature #5) ----

export interface LearningDNA {
  totalAttempts: number;
  independentSolvePct: number;
  hintPct: number;
  solutionViewedPct: number;
  avgFirstAttemptMin: number | null;
  retrySuccessPct: number | null;
  strongAreas: string[];
  weakAreas: string[];
  behaviors: string[];
}

export function computeLearningDNA(
  attempts: PracticeAttemptRecord[],
  progress: Record<string, JavaTopicProgressRecord>
): LearningDNA {
  const total = attempts.length;
  const independent = attempts.filter(isIndependentSolve).length;
  const withHints = attempts.filter((a) => a.hintsUsed > 0).length;
  const viewedSolution = attempts.filter((a) => a.solutionViewed).length;
  const timed = attempts.filter((a) => a.firstAttemptMin != null && a.firstAttemptMin > 0);
  const retried = attempts.filter((a) => a.retrySolved !== null && a.retrySolved !== undefined);

  const accs = accuracyByTopic(attempts, progress);

  const behaviors: string[] = [];
  if (total > 0) {
    const indepPct = Math.round((independent / total) * 100);
    if (indepPct >= 80) behaviors.push('Strong independence — rarely needs the solution');
    else if (indepPct >= 55) behaviors.push('Moderate independence — occasional solution peeking');
    else behaviors.push('Leans on solutions — attempt solo before revealing');

    if (withHints / total > 0.5) behaviors.push('Uses hints frequently — try one hint max before retrying');
    if (timed.length >= 5) {
      const avg = timed.reduce((s, a) => s + (a.firstAttemptMin ?? 0), 0) / timed.length;
      if (avg <= 20) behaviors.push('Fast first attempts — watch for missed edge cases');
      else behaviors.push(`Average first attempt ${Math.round(avg)} min — practice timed sets`);
    }
    if (retried.length >= 3) {
      const retryOk = retried.filter((a) => a.retrySolved).length;
      if (retryOk / retried.length >= 0.7)
        behaviors.push('Improves significantly after feedback — great recovery rate');
      else behaviors.push('Struggles on second attempts too — revisit fundamentals, not just the problem');
    }
  }

  return {
    totalAttempts: total,
    independentSolvePct: total ? Math.round((independent / total) * 100) : 0,
    hintPct: total ? Math.round((withHints / total) * 100) : 0,
    solutionViewedPct: total ? Math.round((viewedSolution / total) * 100) : 0,
    avgFirstAttemptMin:
      timed.length > 0
        ? Math.round(timed.reduce((s, a) => s + (a.firstAttemptMin ?? 0), 0) / timed.length)
        : null,
    retrySuccessPct:
      retried.length > 0
        ? Math.round((retried.filter((a) => a.retrySolved).length / retried.length) * 100)
        : null,
    strongAreas: [...accs].reverse().filter((t) => t.accuracyPct >= 85).slice(-3).map((t) => t.label),
    weakAreas: accs.filter((t) => t.accuracyPct < 65).slice(0, 3).map((t) => t.label),
    behaviors,
  };
}

// ---- placement readiness score (feature #1) ----

export interface ReadinessComponent {
  key: string;
  label: string;
  pct: number;
  weight: number;
  detail: string;
}

export interface ReadinessResult {
  components: ReadinessComponent[];
  trueReadiness: number;
  bottleneck: ReadinessComponent | null;
  recommendedAction: string;
  moduleScores: ModuleScore[];
  hasEnoughData: boolean;
}

const ACTION_FOR_COMPONENT: Record<string, (c: ReadinessComponent) => string> = {
  knowledge: (c) =>
    `Deep-dive your lowest module (${c.detail}) — learn → implement → practice before moving on.`,
  coding: () => `Solve 3 Easy problems in your weakest area without hints, then review mistakes.`,
  solving: () => `Run a timed set: 2 Medium problems, no hints, 35 minutes each.`,
  interview: () => `Do a 30-minute self-mock: answer your lowest-confidence questions out loud, no notes.`,
  retention: () => `Clear your revision backlog today — active recall only, no rereading.`,
  consistency: () => `Schedule fixed daily study blocks (even 45 focused minutes beats an 8-hour plan).`,
};

export function computeReadiness(input: {
  progress: Record<string, JavaTopicProgressRecord>;
  attempts: PracticeAttemptRecord[];
  revisions: RevisionRecord[];
  interviewProgress: Record<string, InterviewProgressRecord>;
  sessions: StudySessionRecord[];
}): ReadinessResult {
  const { progress, attempts, revisions, interviewProgress, sessions } = input;
  const modules = computeModuleScores(progress);

  // Knowledge: priority-weighted module completion
  let kw = 0;
  let kwSum = 0;
  for (const m of modules) {
    const modTopics = JAVA_ROADMAP_TOPICS.filter((t) => t.module === m.module);
    const avgPriority =
      modTopics.reduce((s, t) => s + (PRIORITY_WEIGHT[t.priority] ?? 0.5), 0) / (modTopics.length || 1);
    kw += m.pct * avgPriority;
    kwSum += avgPriority;
  }
  const knowledgePct = kwSum > 0 ? Math.round(kw / kwSum) : 0;

  // Coding ability: independence-weighted accuracy scaled by volume
  const totalAttempts = attempts.length;
  let codingPct = 0;
  if (totalAttempts > 0) {
    const diffWeight: Record<string, number> = { Easy: 0.8, Medium: 1, Hard: 1.3 };
    let weightedSolve = 0;
    let weightTotal = 0;
    for (const a of attempts) {
      const w = diffWeight[a.difficulty ?? 'Easy'] ?? 1;
      weightTotal += w;
      if (isIndependentSolve(a)) weightedSolve += w;
    }
    const base = weightTotal > 0 ? weightedSolve / weightTotal : 0;
    const volumeFactor = Math.min(1, Math.sqrt(totalAttempts / 40)); // saturates at ~40 attempts
    codingPct = Math.round(base * (0.6 + 0.4 * volumeFactor) * 100);
  }

  // Problem solving: difficulty-weighted raw solve rate incl. retries + recovery bonus
  let solvingPct = 0;
  if (totalAttempts > 0) {
    const diffWeight: Record<string, number> = { Easy: 0.8, Medium: 1, Hard: 1.3 };
    let ws = 0;
    let wt = 0;
    for (const a of attempts) {
      const w = diffWeight[a.difficulty ?? 'Easy'] ?? 1;
      wt += w;
      if (a.solved || a.retrySolved) ws += w;
    }
    const failedFirst = attempts.filter((a) => !a.solved && a.retrySolved === true).length;
    const recoverable = attempts.filter((a) => !a.solved).length;
    const recoveryBonus = recoverable > 0 ? (failedFirst / recoverable) * 10 : 0;
    solvingPct = Math.min(100, Math.round((ws / wt) * 100 + recoveryBonus));
  }

  // Interview ability: coverage + confidence across seeded questions
  const questionIds = Object.keys(interviewProgress);
  let interviewPct = 0;
  if (questionIds.length > 0) {
    const answered = questionIds.filter((q) => interviewProgress[q].answerStatus === 'answered').length;
    const avgConf =
      questionIds.reduce((s, q) => s + (interviewProgress[q].confidence ?? 0), 0) /
      questionIds.length /
      5;
    interviewPct = Math.round((answered / questionIds.length) * 60 + avgConf * 40);
  }

  // Retention: revision throughput with overdue penalty
  const today = todayStr();
  const completedRevs = revisions.filter((r) => !!r.completedAt).length;
  const dueRevs = revisions.filter((r) => !r.completedAt && r.scheduledFor <= today).length;
  const upcomingRevs = revisions.filter((r) => !r.completedAt && r.scheduledFor > today).length;
  let retentionPct = 50; // neutral when no schedule exists yet
  if (revisions.length > 0) {
    retentionPct = Math.round((completedRevs / (completedRevs + dueRevs + upcomingRevs || 1)) * 100);
    retentionPct = Math.max(0, retentionPct - dueRevs * 5); // overdue backlog hurts
  }

  // Consistency: distinct study days in the last 14 (sessions ∪ attempt days)
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 13);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const days = new Set<string>();
  for (const s of sessions) if (s.sessionDate >= cutoffStr && s.hours > 0) days.add(s.sessionDate);
  for (const a of attempts) if (a.attemptDate >= cutoffStr) days.add(a.attemptDate);
  const consistencyPct = Math.min(100, Math.round((days.size / 14) * 100));

  const components: ReadinessComponent[] = [
    {
      key: 'knowledge',
      label: 'Java Knowledge',
      pct: knowledgePct,
      weight: 0.3,
      detail: '',
    },
    { key: 'coding', label: 'Coding Ability', pct: codingPct, weight: 0.2, detail: '' },
    { key: 'solving', label: 'Problem Solving', pct: solvingPct, weight: 0.15, detail: '' },
    { key: 'interview', label: 'Interview Ability', pct: interviewPct, weight: 0.15, detail: '' },
    { key: 'retention', label: 'Retention', pct: retentionPct, weight: 0.1, detail: '' },
    { key: 'consistency', label: 'Consistency', pct: consistencyPct, weight: 0.1, detail: '' },
  ];

  const trueReadiness = Math.round(
    components.reduce((s, c) => s + c.pct * c.weight, 0) /
      components.reduce((s, c) => s + c.weight, 0)
  );

  const scored = [...components].sort((a, b) => a.pct - b.pct);
  const bottleneck = scored[0]?.pct === 100 ? null : (scored[0] ?? null);
  const weakestModule = [...modules].sort((a, b) => a.pct - b.pct)[0];
  components.find((c) => c.key === 'knowledge')!.detail =
    weakestModule ? `${weakestModule.module} ${weakestModule.pct}%` : '';

  const recommendedAction = bottleneck
    ? (ACTION_FOR_COMPONENT[bottleneck.key]?.(bottleneck) ??
      'Keep practicing — review your mistake journal.')
    : 'All systems green — run a full mock interview to stay sharp.';

  return {
    components,
    trueReadiness,
    bottleneck,
    recommendedAction,
    moduleScores: modules,
    hasEnoughData: totalAttempts >= 5,
  };
}

// ---- AI study planner (feature #4) — deterministic plan + copyable prompt ----

export interface PlanBlock {
  title: string;
  minutes: number;
  reason: string;
  kind: 'revision' | 'weakness' | 'learning' | 'dsa' | 'interview';
}

export interface StudyPlan {
  blocks: PlanBlock[];
  prompt: string;
  capacityHours: number;
}

export function generateStudyPlan(input: {
  progress: Record<string, JavaTopicProgressRecord>;
  attempts: PracticeAttemptRecord[];
  revisions: RevisionRecord[];
  interviewProgress: Record<string, InterviewProgressRecord>;
  sessions: StudySessionRecord[];
  capacityHours?: number;
}): StudyPlan {
  const { progress, attempts, revisions, interviewProgress } = input;
  const capacityHours = input.capacityHours ?? 6;
  const today = todayStr();
  const blocks: PlanBlock[] = [];

  // 1. Revision due (overdue first)
  const due = revisions
    .filter((r) => !r.completedAt && r.scheduledFor <= today)
    .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor))
    .slice(0, 3);
  if (due.length > 0) {
    const labels = due.map((r) => getJavaTopic(r.topicId)?.title ?? r.topicId);
    blocks.push({
      kind: 'revision',
      title: `Revision: ${labels.join(', ')}`,
      minutes: 45,
      reason: due[0].scheduledFor < today ? 'Revision overdue' : 'Revision due today',
    });
  }

  // 2. Weakest area drill
  const weak = detectWeakAreas(attempts, progress)[0];
  if (weak) {
    blocks.push({
      kind: 'weakness',
      title: `Weak-area drill: ${weak.label}`,
      minutes: 60,
      reason: `${weak.accuracyPct}% accuracy over ${weak.total} attempts`,
    });
  }

  // 3. Next high-priority unstarted/early topic (adaptive roadmap lite)
  const nextTopic =
    JAVA_ROADMAP_TOPICS.filter(
      (t) => t.priority === 'High' && (STATUS_KNOWLEDGE_PCT[progress[t.id]?.status ?? 'planned'] ?? 0) < 60
    )
      .sort((a, b) => a.tier - b.tier || b.priority.localeCompare(a.priority))[0] ?? null;
  if (nextTopic) {
    blocks.push({
      kind: 'learning',
      title: `Learn: ${nextTopic.title}`,
      minutes: 60,
      reason: nextTopic.id === weak?.key ? 'Overlaps with weakness drill' : `Tier ${nextTopic.tier} · ${nextTopic.priority} priority`,
    });
  }

  // 4. DSA practice targeting the weakest practiced pattern (or roadmap topic)
  const dsaTarget = weak?.key ?? nextTopic?.id ?? 'arrays';
  blocks.push({
    kind: 'dsa',
    title: `DSA practice: ${getJavaTopic(dsaTarget)?.title ?? dsaTarget} problems`,
    minutes: 90,
    reason: weak ? `Fix ${weak.accuracyPct}% accuracy` : 'Build fluency on current topic',
  });

  // 5. Interview quiz on weakest category
  const notStartedCount = Object.keys(interviewProgress).length;
  blocks.push({
    kind: 'interview',
    title: notStartedCount > 0 ? 'Interview quiz: revisit needs_revision questions' : 'Interview quiz: Collections + Core Java',
    minutes: 30,
    reason: notStartedCount > 0 ? `${notStartedCount} questions in rotation` : 'No interview questions attempted yet',
  });

  // Scale block durations to available capacity
  const plannedMinutes = blocks.reduce((s, b) => s + b.minutes, 0);
  const scale = capacityHours * 60 > 0 ? Math.min(1.5, (capacityHours * 60) / (plannedMinutes || 1)) : 1;
  const scaled = blocks.map((b) => ({ ...b, minutes: Math.max(20, Math.round((b.minutes * scale) / 5) * 5) }));

  // Copyable ChatGPT tutor prompt
  const dna = computeLearningDNA(attempts, progress);
  const mismatch = detectConfidenceMismatches(attempts, progress)[0];
  const readiness = computeReadiness(input);
  const lines = [
    'Act as my strict Java placement interviewer and tutor for tomorrow.',
    '',
    'My profile:',
    `- True placement readiness: ${readiness.trueReadiness}%`,
    `- Components: ${readiness.components.map((c) => `${c.label} ${c.pct}%`).join(', ')}`,
    `- Weak areas: ${detectWeakAreas(attempts, progress).map((w) => `${w.label} (${w.accuracyPct}%)`).join(', ') || 'none detected yet'}`,
    dna.totalAttempts > 0
      ? `- Practice behavior: ${dna.independentSolvePct}% solved without viewing solutions across ${dna.totalAttempts} logged attempts`
      : '- No practice attempts logged yet',
    mismatch
      ? `- Confidence mismatch: I rated ${mismatch.label} ${mismatch.selfConfidence}/5 but accuracy is ${mismatch.accuracyPct}%`
      : '',
    due.length > 0
      ? `- Revisions due: ${due.map((r) => getJavaTopic(r.topicId)?.title ?? r.topicId).join(', ')}`
      : '',
    '',
    'Tomorrow\'s draft plan:',
    ...scaled.map((b, i) => `${i + 1}. ${b.title} — ${b.minutes} min (${b.reason})`),
    '',
    'Rules: do NOT give me full solutions. Give hints only after I attempt.',
    'Quiz me at the end and tell me what to log as my main mistake.',
  ].filter(Boolean);

  return { blocks: scaled, prompt: lines.join('\n'), capacityHours };
}

// ---- misc shared helpers used by pages ----

export function statusOrder(status: string): number {
  const i = JAVA_STATUSES.indexOf(status as never);
  return i === -1 ? -1 : i;
}

export function pctBar(pct: number): string {
  const filled = Math.round(pct / 5);
  return '█'.repeat(filled) + '░'.repeat(20 - filled);
}

// ---- topic mastery badges (feature #13) ----

export interface Badge {
  key: string;
  title: string;
  description: string;
  earned: boolean;
  progressPct: number;
}

function activeDayCount(sessions: StudySessionRecord[], attempts: PracticeAttemptRecord[]): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 13);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const days = new Set<string>();
  for (const s of sessions) if (s.sessionDate >= cutoffStr && s.hours > 0) days.add(s.sessionDate);
  for (const a of attempts) if (a.attemptDate >= cutoffStr) days.add(a.attemptDate);
  return days.size;
}

export function computeBadges(input: {
  progress: Record<string, JavaTopicProgressRecord>;
  attempts: PracticeAttemptRecord[];
  revisions: RevisionRecord[];
  interviewProgress: Record<string, InterviewProgressRecord>;
  sessions: StudySessionRecord[];
}): Badge[] {
  const { progress, attempts, revisions, interviewProgress, sessions } = input;

  // Specialist: best-performing topic with enough volume
  const accs = accuracyByTopic(attempts, progress).filter((t) => t.total >= 4);
  const best = [...accs].sort((a, b) => b.accuracyPct - a.accuracyPct)[0];
  let specialistPct = 0;
  if (best) {
    const volumeFactor = Math.min(1, best.total / 8);
    specialistPct = Math.round(best.accuracyPct * volumeFactor);
  }

  const dna = computeLearningDNA(attempts, progress);

  const answeredStrong = Object.values(interviewProgress).filter(
    (r) => r.answerStatus === 'answered' && r.confidence >= 4
  ).length;

  const revisionsDone = revisions.filter((r) => r.completedAt).length;

  const mistakeSessions = sessions.filter((s) => !!s.mainMistake).length;

  const knowledgePct =
    computeModuleScores(progress).reduce((s, m) => s + m.pct, 0) /
    (MODULE_ORDER.length || 1);

  const mk = (
    key: string,
    title: string,
    description: string,
    current: number,
    target: number
  ): Badge => ({
    key,
    title,
    description,
    earned: current >= target,
    progressPct: Math.min(100, Math.round((current / target) * 100)),
  });

  return [
    {
      key: 'specialist',
      title: 'Topic Specialist',
      description: '85%+ accuracy with 8+ attempts on one topic',
      earned: !!best && best.accuracyPct >= 85 && best.total >= 8,
      progressPct: Math.min(specialistPct, 100),
    },
    mk('independent', 'Independent Solver', '80% of 20+ attempts solved without viewing solutions', dna.independentSolvePct * Math.min(1, dna.totalAttempts / 20), 80),
    mk('consistency', 'Consistency Beast', '10 active study days in the last 14', activeDayCount(sessions, attempts), 10),
    mk('interviewer', 'Interview Sharp', '10 questions answered at confidence 4+', answeredStrong, 10),
    mk('reviser', 'Revision Master', 'Complete 10 spaced revisions', revisionsDone, 10),
    mk('debugger', 'Debugger', 'Record main mistakes from 10 sessions', mistakeSessions, 10),
    mk('halfway', 'Halfway There', 'Reach 50% average module knowledge', Math.round(knowledgePct), 50),
  ];
}

// ---- burnout / overload detection (feature #20) ----

export type BurnoutLevel = 'none' | 'watch' | 'overload' | 'stall';

export interface BurnoutStatus {
  level: BurnoutLevel;
  message: string;
}

function weekWindow(sessions: StudySessionRecord[], offsetWeeks: number) {
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - 7 * (offsetWeeks + 1) + 1);
  const end = new Date(now);
  end.setDate(end.getDate() - 7 * offsetWeeks + 1);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const inRange = sessions.filter((s) => s.sessionDate >= fmt(start) && s.sessionDate < fmt(end));
  return {
    hours: inRange.reduce((sum, s) => sum + s.hours, 0),
    activeDays: new Set(inRange.filter((s) => s.hours > 0).map((s) => s.sessionDate)).size,
    maxDayHours: inRange.reduce((m, s) => Math.max(m, s.hours), 0),
  };
}

export function detectBurnoutRisk(sessions: StudySessionRecord[]): BurnoutStatus {
  const last = weekWindow(sessions, 0);
  const prev = weekWindow(sessions, 1);

  if (last.hours > 45 || last.maxDayHours > 11) {
    return {
      level: 'overload',
      message:
        'You logged heavy hours this week. Sustainable consistency beats burnout — cap sessions at 5–6 focused hours and protect sleep.',
    };
  }
  if (prev.activeDays >= 5 && last.activeDays <= 1) {
    return {
      level: 'stall',
      message:
        'Momentum drop: you went from near-daily study to almost none this week. Restart with one short 45-minute session today.',
    };
  }
  if (last.hours > 35 || last.maxDayHours > 9) {
    return {
      level: 'watch',
      message: 'Hours are climbing. Watch for fatigue — quality of practice matters more than quantity.',
    };
  }
  return { level: 'none', message: '' };
}

// ---- company-specific readiness (feature #21) ----

export interface CompanyProfile {
  id: string;
  name: string;
  style: string;
  focusModules: JavaModule[];
  interviewCategories: string[];
  notes: string[];
}

export function companyReadinessPct(
  company: CompanyProfile,
  moduleScores: ModuleScore[],
  interviewProgress: Record<string, InterviewProgressRecord>,
  questionCategoryById: Record<string, string>
): number {
  const focusPcts = company.focusModules.map(
    (mod) => moduleScores.find((m) => m.module === mod)?.pct ?? 0
  );
  const knowledgeAvg =
    focusPcts.length > 0 ? focusPcts.reduce((s, p) => s + p, 0) / focusPcts.length : 0;

  const relevantQuestions = Object.entries(questionCategoryById).filter(([, cat]) =>
    company.interviewCategories.includes(cat)
  );
  let interviewPct = 50; // neutral if nothing attempted yet
  if (relevantQuestions.length > 0) {
    const strong = relevantQuestions.filter(([qid]) => {
      const rec = interviewProgress[qid];
      return rec?.answerStatus === 'answered' && rec.confidence >= 3;
    }).length;
    interviewPct = (strong / relevantQuestions.length) * 100;
  }

  return Math.round(knowledgeAvg * 0.7 + interviewPct * 0.3);
}
