// Java Placement OS — static roadmap catalog (spec sections 16-23).
// Per-user progress lives in java_topic_progress (see lib/db/java.ts).

export type JavaModule =
  | 'Core Fundamentals'
  | 'OOP'
  | 'Collections'
  | 'Exceptions'
  | 'Generics'
  | 'Java 8+'
  | 'Multithreading'
  | 'Common APIs';

export type JavaPriority = 'High' | 'Medium' | 'Low';

export interface JavaRoadmapTopic {
  id: string;
  title: string;
  module: JavaModule;
  tier: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  priority: JavaPriority;
  estimatedHours: number;
  subtopics: string[];
}

export const JAVA_STATUSES = [
  'planned',
  'learning',
  'implementing',
  'practicing',
  'revising',
  'interview_ready',
  'mastered',
] as const;

export type JavaStatus = (typeof JAVA_STATUSES)[number];

export const STATUS_META: Record<JavaStatus, { label: string; emoji: string; color: string }> = {
  planned: { label: 'Planned', emoji: '📌', color: 'var(--color-text-tertiary)' },
  learning: { label: 'Learning', emoji: '📖', color: 'var(--color-accent-blue)' },
  implementing: { label: 'Implementing', emoji: '💻', color: 'var(--color-accent-purple)' },
  practicing: { label: 'Practicing', emoji: '🧩', color: 'var(--color-accent-yellow)' },
  revising: { label: 'Revising', emoji: '🔁', color: 'var(--color-accent-secondary)' },
  interview_ready: { label: 'Interview Ready', emoji: '🎤', color: 'var(--color-accent-green)' },
  mastered: { label: 'Mastered', emoji: '✅', color: 'var(--color-success)' },
};

export const CONFIDENCE_LABELS: Record<number, string> = {
  0: '',
  1: 'I do not understand it',
  2: 'I understand the theory',
  3: 'I can write code with some help',
  4: 'I can solve related interview questions',
  5: 'I can explain/teach it confidently',
};

// Spec section 9 — completion criteria checklist.
export const TOPIC_CHECKLIST: { key: string; label: string }[] = [
  { key: 'concept', label: 'Understand the basic concept' },
  { key: 'examples', label: 'Write examples from memory' },
  { key: 'experiment', label: 'Experiment with the concept' },
  { key: 'edge-cases', label: 'Understand common edge cases' },
  { key: 'easy-problems', label: 'Solve Easy problems' },
  { key: 'medium-problems', label: 'Solve Medium problems where appropriate' },
  { key: 'interview-questions', label: 'Answer interview questions' },
  { key: 'documented', label: 'Create/update Obsidian documentation' },
  { key: 'revision-1', label: 'Complete first revision' },
  { key: 'explain', label: 'Explain the concept without notes' },
];

export const MODULE_ORDER: JavaModule[] = [
  'Core Fundamentals',
  'OOP',
  'Collections',
  'Exceptions',
  'Generics',
  'Java 8+',
  'Multithreading',
  'Common APIs',
];

const T = (
  id: string,
  title: string,
  module: JavaModule,
  tier: number,
  difficulty: JavaRoadmapTopic['difficulty'],
  priority: JavaPriority,
  estimatedHours: number,
  subtopics: string[]
): JavaRoadmapTopic => ({ id, title, module, tier, difficulty, priority, estimatedHours, subtopics });

export const JAVA_ROADMAP_TOPICS: JavaRoadmapTopic[] = [
  // ---- Tier 1 — Core Fundamentals ----
  T('jdk-jre-jvm', 'JDK, JRE & JVM', 'Core Fundamentals', 1, 'Easy', 'High', 2, ['JDK vs JRE vs JVM', 'Compilation process', 'Bytecode', 'Platform independence']),
  T('variables-types', 'Variables & Data Types', 'Core Fundamentals', 1, 'Easy', 'High', 2, ['Primitive types', 'Reference types', 'Type casting', 'Keywords']),
  T('operators-io', 'Operators & Input/Output', 'Core Fundamentals', 1, 'Easy', 'High', 2, ['Arithmetic/logical operators', 'Scanner input', 'Formatted output']),
  T('control-flow', 'Control Flow', 'Core Fundamentals', 1, 'Easy', 'High', 3, ['if / else / switch', 'for / while / do-while', 'break & continue', 'Nested loops']),
  T('methods', 'Methods & Recursion', 'Core Fundamentals', 1, 'Medium', 'High', 4, ['Declaration & return values', 'Method overloading', 'Pass-by-value', 'Recursion basics', 'Varargs']),
  T('arrays', 'Arrays', 'Core Fundamentals', 1, 'Medium', 'High', 5, ['1D & 2D arrays', 'Traversal', 'Searching', 'Sorting basics', 'Arrays utilities']),
  T('strings', 'Strings', 'Core Fundamentals', 1, 'Medium', 'High', 5, ['String methods & comparison', 'Immutability', 'String pool', 'StringBuilder', 'StringBuffer']),

  // ---- Tier 2 — OOP ----
  T('classes-objects', 'Classes & Objects', 'OOP', 2, 'Medium', 'High', 4, ['Fields & methods', 'Constructors', 'this keyword', 'static & final']),
  T('encapsulation', 'Encapsulation', 'OOP', 2, 'Easy', 'High', 2, ['Getters/setters', 'Access modifiers', 'Data hiding']),
  T('inheritance', 'Inheritance', 'OOP', 2, 'Medium', 'High', 4, ['extends', 'super keyword', 'Method overriding', 'Object class']),
  T('polymorphism', 'Polymorphism', 'OOP', 2, 'Medium', 'High', 4, ['Runtime vs compile-time', 'Overloading vs overriding', 'Dynamic dispatch']),
  T('abstraction', 'Abstraction: Abstract Classes & Interfaces', 'OOP', 2, 'Medium', 'High', 5, ['Abstract classes', 'Interfaces', 'Interface default methods', 'When to use which']),

  // ---- Tier 3 — Collections ----
  T('list', 'List: ArrayList & LinkedList', 'Collections', 3, 'Medium', 'High', 5, ['ArrayList internals', 'LinkedList use cases', 'Array vs ArrayList']),
  T('set', 'Set: HashSet & TreeSet', 'Collections', 3, 'Medium', 'High', 4, ['HashSet', 'LinkedHashSet', 'TreeSet ordering', 'HashSet vs TreeSet']),
  T('map', 'Map: HashMap & TreeMap', 'Collections', 3, 'Hard', 'High', 6, ['HashMap internal working', 'hashCode & equals', 'LinkedHashMap / TreeMap', 'HashMap vs Hashtable']),
  T('queue-deque', 'Queue, Deque & PriorityQueue', 'Collections', 3, 'Medium', 'High', 4, ['Queue & Deque', 'PriorityQueue', 'Min heap / max heap patterns']),
  T('iteration-ordering', 'Iteration & Ordering', 'Collections', 3, 'Easy', 'High', 3, ['Enhanced for loop', 'Iterator / ListIterator', 'Comparable', 'Comparator']),

  // ---- Tier 4 — Exceptions ----
  T('exceptions', 'Exception Handling', 'Exceptions', 4, 'Medium', 'Medium', 4, ['try / catch / finally', 'throw vs throws', 'Checked vs unchecked', 'Exception hierarchy']),
  T('custom-exceptions', 'Custom Exceptions', 'Exceptions', 4, 'Easy', 'Low', 2, ['Extending Exception / RuntimeException', 'When to create custom exceptions']),

  // ---- Tier 5 — Generics ----
  T('generics', 'Generics Basics', 'Generics', 5, 'Medium', 'Medium', 3, ['Generic classes', 'Generic methods', 'Type parameters', 'Wildcards basics']),

  // ---- Tier 6 — Java 8+ ----
  T('lambdas', 'Lambda Expressions & Functional Interfaces', 'Java 8+', 6, 'Medium', 'Medium', 4, ['Lambda syntax', 'Predicate / Consumer / Function / Supplier', 'Method references']),
  T('streams', 'Streams API', 'Java 8+', 6, 'Medium', 'Medium', 5, ['filter / map / sorted', 'collect & reduce', 'anyMatch / allMatch', 'distinct / count']),
  T('optional', 'Optional Basics', 'Java 8+', 6, 'Easy', 'Low', 2, ['Avoiding null checks', 'of / empty / ofNullable', 'orElse / ifPresent']),

  // ---- Tier 7 — Multithreading Basics ----
  T('threads-basics', 'Threads & Runnable', 'Multithreading', 7, 'Medium', 'Medium', 4, ['Thread class & Runnable', 'Thread lifecycle', 'sleep() & join()', 'Race conditions']),
  T('synchronization', 'Synchronization Basics', 'Multithreading', 7, 'Hard', 'Low', 3, ['synchronized keyword', 'Locks overview', 'ExecutorService basics']),

  // ---- Tier 8 — Common APIs ----
  T('utility-apis', 'Math, Arrays & Collections Utilities', 'Common APIs', 8, 'Easy', 'Medium', 2, ['Math class', 'Arrays.* helpers', 'Collections.* helpers', 'Random']),
  T('date-time', 'Date & Time API', 'Common APIs', 8, 'Easy', 'Low', 2, ['LocalDate / LocalTime', 'LocalDateTime', 'Formatting & parsing']),
];

export const ROADMAP_TOPIC_IDS = JAVA_ROADMAP_TOPICS.map((t) => t.id);

export function getJavaTopic(topicId: string): JavaRoadmapTopic | undefined {
  return JAVA_ROADMAP_TOPICS.find((t) => t.id === topicId);
}

// Spaced revision intervals in days (spec section 14).
export const REVISION_INTERVALS = [1, 3, 7, 14, 30];

// Concept dependency graph (spec section 10 / feature #10).
// topicId -> roadmap topic ids that should be understood first.
export const TOPIC_PREREQUISITES: Record<string, string[]> = {
  'jdk-jre-jvm': [],
  'variables-types': ['jdk-jre-jvm'],
  'operators-io': ['variables-types'],
  'control-flow': ['operators-io'],
  methods: ['control-flow'],
  arrays: ['methods', 'control-flow'],
  strings: ['arrays', 'methods'],
  'classes-objects': ['methods', 'variables-types'],
  encapsulation: ['classes-objects'],
  inheritance: ['classes-objects'],
  polymorphism: ['inheritance', 'methods'],
  abstraction: ['inheritance', 'polymorphism'],
  list: ['classes-objects', 'generics'],
  set: ['list'],
  map: ['set', 'strings'],
  'queue-deque': ['list'],
  'iteration-ordering': ['list', 'set'],
  exceptions: ['classes-objects', 'inheritance'],
  'custom-exceptions': ['exceptions'],
  generics: ['classes-objects'],
  lambdas: ['iteration-ordering', 'abstraction'],
  streams: ['lambdas', 'generics'],
  optional: ['lambdas'],
  'threads-basics': ['classes-objects', 'exceptions'],
  synchronization: ['threads-basics'],
  'utility-apis': ['arrays', 'list'],
  'date-time': [],
};

export function getPrerequisites(topicId: string): string[] {
  return TOPIC_PREREQUISITES[topicId] ?? [];
}

// A prerequisite is "met" when the topic is at least practicing with confidence >= 3.
export function isPrereqMet(
  prereqId: string,
  progress: Record<string, { status?: string; confidence?: number }>
): boolean {
  const p = progress[prereqId];
  if (!p) return false;
  const order = JAVA_STATUSES.indexOf(p.status as JavaStatus);
  return order >= JAVA_STATUSES.indexOf('practicing') && (p.confidence ?? 0) >= 3;
}
