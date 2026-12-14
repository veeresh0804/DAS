export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type VerificationStatus = 'verified' | 'manual' | 'pending';

export type ProblemStatus = 'solved' | 'skipped' | 'none';

export type UserRole = 'student' | 'admin';

export interface YouTubeLink {
  topic: string;
  url: string;
}

export interface Problem {
  id: string;
  leetcodeNumber: number;
  title: string;
  difficulty: Difficulty;
  link: string;
  topicId: string;
}

export interface DayProblemRef {
  problemId: string;
  isReview: boolean;
}

export interface CurriculumDay {
  dayNumber: number;
  topics: string[];
  description: string;
  youtubeLinks: YouTubeLink[];
  problems: DayProblemRef[];
}

export interface UserProgressRecord {
  problemId: string;
  status: ProblemStatus;
  verification: VerificationStatus;
  submissionUrl?: string;
  solvedAt?: string;
}

export interface StudentUser {
  id: string;
  email: string;
  name: string;
  leetcodeUsername?: string;
  role: UserRole;
  startDate?: string;
}

export interface DashboardStats {
  totalSolved: number;
  verifiedSolved: number;
  manualSolved: number;
  currentStreak: number;
  longestStreak: number;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
}

export interface TopicMasteryItem {
  topicId: string;
  topicName: string;
  solved: number;
  total: number;
  percentage: number;
}

export interface DecayFlagItem {
  topicId: string;
  topicName: string;
  daysSinceLastTouch: number;
}

export interface GroupAverage {
  avgSolved: number;
  avgStreak: number;
  avgCurrentDay: number;
}

export interface StudentSummary {
  id: string;
  name: string;
  totalSolved: number;
  verifiedSolved: number;
  currentDay: number;
  streak: number;
  isOnPace: boolean;
}

export interface WeeklyDigestData {
  weekStart: string;
  weekEnd: string;
  problemsSolved: number;
  targetCount: number;
  verifiedSolved: number;
  manualSolved: number;
  currentStreak: number;
  weakestTopic: string;
  weakestTopicPercentage: number;
  daysActive: number;
}

// ---- LeetCode Problems ----

export interface LeetCodeProblem {
  id: number;
  leetcode_id: number;
  title: string;
  slug: string;
  difficulty: Difficulty;
  topics: string[];
  companies: string[];
  acceptance_rate: number | null;
  paid_only: boolean;
  url: string;
  tags: string[];
  created_at: string;
}

export interface LeetCodeProgress {
  problemId: string;   // slug (e.g. "two-sum")
  status: ProblemStatus;
  verification: VerificationStatus;
  submissionUrl?: string;
  solvedAt?: string;
}

// ---- Preparation Questions ----

export type PreparationCategory = 'database' | 'shell' | 'sql' | 'company' | 'interview' | 'os' | 'cn' | 'dbms';

// ---- Curriculum Topics ----

export const CURRICULUM_TOPICS = [
  'Java Basics',
  'Operators',
  'Control Flow',
  'Methods',
  'Recursion',
  'Arrays',
  'Strings',
  'Matrix',
  'Hashing',
  'Linked List',
  'Stacks',
  'Queues',
  'Sorting Algorithms',
  'Binary Search',
  'Two Pointers',
  'Sliding Window',
  'Bit Manipulation',
  'Binary Trees',
  'Binary Search Trees',
  'Heaps',
  'Tries',
  'Graphs',
  'Disjoint Set Union',
  'Segment Tree',
  'Backtracking',
  'Greedy',
  'Divide and Conquer',
  '1D Dynamic Programming',
  '2D Dynamic Programming',
  'Advanced Graphs',
  'Math and Number Theory',
  'String Matching',
  'Advanced Trie',
  'Game Theory',
  'OOP and Design',
  'Competitive Programming',
  'Uncategorized',
] as const;

export type CurriculumTopic = typeof CURRICULUM_TOPICS[number];

export const TOPIC_GROUPS: { label: string; topics: CurriculumTopic[] }[] = [
  {
    label: 'Java Foundations',
    topics: ['Java Basics', 'Operators', 'Control Flow', 'Methods', 'Recursion'],
  },
  {
    label: 'Linear Data Structures',
    topics: ['Arrays', 'Strings', 'Matrix', 'Hashing', 'Linked List', 'Stacks', 'Queues'],
  },
  {
    label: 'Core Algorithms',
    topics: [
      'Sorting Algorithms', 'Binary Search', 'Two Pointers',
      'Sliding Window', 'Bit Manipulation',
    ],
  },
  {
    label: 'Non-Linear Data Structures',
    topics: [
      'Binary Trees', 'Binary Search Trees', 'Heaps',
      'Tries', 'Graphs', 'Disjoint Set Union', 'Segment Tree',
    ],
  },
  {
    label: 'Algorithm Paradigms',
    topics: [
      'Backtracking', 'Greedy', 'Divide and Conquer',
      '1D Dynamic Programming', '2D Dynamic Programming', 'Advanced Graphs',
    ],
  },
  {
    label: 'Specialized & Advanced',
    topics: [
      'Math and Number Theory', 'String Matching', 'Advanced Trie',
      'Game Theory', 'OOP and Design', 'Competitive Programming',
    ],
  },
];

export interface SortedProblem {
  id: number;
  title: string;
  slug: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  paidOnly: boolean;
  acceptanceRate: number;
  topics: string[];
  companies: string[];
  curriculumTopic: CurriculumTopic;
  topicPosition: number;
  sortOrder: number;
  importance: 'Core' | 'Practice' | 'Optional';
  prerequisites?: string[];
}

// ---- Preparation Questions ----

export interface PreparationQuestion {
  id: number;
  source_id: number | null;
  title: string;
  slug: string;
  difficulty: Difficulty;
  url: string | null;
  acceptance_rate: number | null;
  paid_only: boolean;
  topics: string[];
  companies: string[];
  category: string;
  importance: 'Core' | 'Practice' | 'Optional';
  topic_position: number;
  sort_order: number;
  created_at: string;
}
