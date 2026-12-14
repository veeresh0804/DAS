// Java Placement OS — seeded interview question bank (spec sections 24 & 35).
// Static content; per-user state lives in interview_question_progress.

export interface InterviewQuestion {
  id: string;
  question: string;
  category:
    | 'Core Java'
    | 'OOP'
    | 'Collections'
    | 'Strings'
    | 'Exceptions'
    | 'Java 8'
    | 'Multithreading'
    | 'JVM';
  topicId?: string; // roadmap topic this belongs to
  answerPoints: string[]; // key points expected in a good answer
}

export const INTERVIEW_CATEGORIES = [
  'Core Java',
  'OOP',
  'Collections',
  'Strings',
  'Exceptions',
  'Java 8',
  'Multithreading',
  'JVM',
] as const;

const q = (
  id: string,
  category: InterviewQuestion['category'],
  question: string,
  topicId: string | undefined,
  ...answerPoints: string[]
): InterviewQuestion => ({ id, category, question, topicId, answerPoints });

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  // ---- JVM / Core ----
  q('jvm-jdk-jre', 'JVM', 'Explain the difference between JVM, JDK and JRE.', 'jdk-jre-jvm',
    'JDK = JRE + development tools (compiler javac, debugger)',
    'JRE = JVM + core libraries needed to run Java apps',
    'JVM executes bytecode and provides platform independence',
    'Write once, run anywhere: source → .class bytecode → JVM'),
  q('heap-vs-stack', 'JVM', 'What is the difference between heap and stack memory?',
    undefined,
    'Stack stores method frames: local variables and references, freed when the method exits',
    'Heap stores objects and instance variables; managed by garbage collection',
    'Each thread has its own stack; heap is shared between threads',
    'StackOverflowError vs OutOfMemoryError'),
  q('garbage-collection', 'JVM', 'What is garbage collection in Java?',
    undefined,
    'Automatic reclaiming of heap memory for objects no longer reachable',
    'References can be strongly/soft/weak/phantom reachable',
    'System.gc() is only a hint, not a command',
    'Common causes of leaks: static collections, unclosed resources, listeners'),

  // ---- Core Java ----
  q('wrapper-classes', 'Core Java', 'What are wrapper classes and why do they exist?', 'variables-types',
    'Object equivalents of primitives (Integer, Double, Boolean...)',
    'Needed for generics/collections which require objects',
    'Autoboxing converts primitive ↔ wrapper automatically',
    'Caching pitfall: Integer.valueOf caches -128..127 so == can mislead'),
  q('autoboxing-pitfall', 'Core Java', 'What is autoboxing? Give one pitfall.',
    'variables-types',
    'Automatic conversion between primitives and wrappers',
    'Pitfall: unboxing null throws NullPointerException',
    'Performance: repeated boxing creates many objects (e.g., in loops)',
    '== compares references for wrappers, use equals()'),
  q('pass-by-value', 'Core Java', 'Is Java pass-by-value or pass-by-reference?',
    'methods',
    'Always pass-by-value: the value of the reference is copied',
    'Reassigning a parameter inside a method does not affect the caller',
    'Mutating the referenced object DOES affect the caller',
    'Classic example: swapping two references does not swap originals'),
  q('final-keyword', 'Core Java', 'What does final mean for variables, methods and classes?',
    'classes-objects',
    'final variable: constant reference/value (cannot reassign)',
    'final method: cannot be overridden',
    'final class: cannot be extended (e.g., String)',
    'final parameter: cannot be reassigned inside the method'),
  q('static-keyword', 'Core Java', 'What does static mean in Java?',
    'classes-objects',
    'Belongs to the class, not to any instance',
    'Static fields shared across all instances',
    'Static methods cannot use this or access instance members directly',
    'Used for utility methods, constants, factory methods'),

  // ---- OOP ----
  q('equals-hashcode', 'OOP', 'Why must equals() and hashCode() be overridden together?',
    undefined,
    'Contract: equal objects must have equal hash codes',
    'Hash-based collections (HashMap/HashSet) locate buckets via hashCode(), then confirm with equals()',
    'Breaking the contract causes duplicate keys/lost entries',
    'Example: custom key class without hashCode() breaks HashMap lookups'),
  q('interface-vs-abstract', 'OOP', 'Interface vs abstract class — when would you choose each?',
    'abstraction',
    'Interface: contract only (default/static methods allowed since Java 8), multiple inheritance of type',
    'Abstract class: shared state + partial implementation, single inheritance',
    'Use interface for capability ("can-do"), abstract class for "is-a" with common code',
    'Class can implement many interfaces but extend one class'),
  q('overloading-vs-overriding', 'OOP', 'Method overloading vs overriding?',
    'polymorphism',
    'Overloading: same name, different parameters, compile-time (static) binding',
    'Overriding: same signature in subclass, runtime (dynamic) binding',
    'Overriding rules: same or covariant return type, cannot reduce visibility',
    '@Override annotation catches signature mistakes'),
  q('string-immutability-why', 'Strings', 'Why is String immutable in Java?', 'strings',
    'Security: filenames, network URLs, class loading rely on immutable strings',
    'String pool sharing is safe because strings cannot change',
    'Thread-safety for free',
    'Cached hashCode improves performance as HashMap keys'),
  q('string-pool', 'Strings', 'What is the String pool? What does new String("abc") do differently from "abc"?',
    'strings',
    'Pool is a JVM area storing unique string literals',
    'Literals are interned: "abc" == "abc" is true',
    'new String("abc") always creates a new heap object, so == fails',
    'intern() moves/returns the pooled reference'),

  // ---- Collections ----
  q('hashmap-working', 'Collections', 'How does HashMap work internally?', 'map',
    'put(): hash key via hashCode() then spread bits to find bucket index',
    'Collisions stored as nodes in the bucket (linked list; treeified at 8+ nodes)',
    'get(): locate bucket by hash, walk nodes comparing hash + equals()',
    'Default capacity 16, load factor 0.75, resizes by doubling',
    'Average O(1) get/put, worst O(log n) after treeification'),
  q('hashmap-vs-hashtable', 'Collections', 'HashMap vs Hashtable?', 'map',
    'HashMap is not synchronized, allows one null key, faster',
    'Hashtable is legacy synchronized, no nulls allowed',
    'For thread-safety prefer ConcurrentHashMap',
    'LinkedHashMap keeps insertion order, TreeMap sorts by key'),
  q('hashmap-vs-treemap', 'Collections', 'HashMap vs TreeMap — when would you pick TreeMap?', 'map',
    'HashMap: O(1) average, unordered',
    'TreeMap: O(log n), sorted key order (natural or Comparator)',
    'TreeMap offers firstKey()/lastKey()/headMap/tailMap range views',
    'Keys must implement Comparable or supply a Comparator'),
  q('arraylist-vs-linkedlist', 'Collections', 'ArrayList vs LinkedList — real-world trade-offs?', 'list',
    'ArrayList: dynamic Object[] array, O(1) random access, cheap appends',
    'LinkedList: doubly linked nodes, O(1) insert/delete at known node, O(n) access',
    'ArrayList wins almost always due to cache locality',
    'Both not synchronized; List.of() for immutables'),
  q('comparable-vs-comparator', 'Collections', 'Comparable vs Comparator?',
    'iteration-ordering',
    'Comparable: natural ordering implemented by the class itself (compareTo)',
    'Comparator: external ordering, multiple strategies (compare)',
    'Comparator helpers: comparing(), thenComparing(), reversed()',
    'Use Comparator.sort on lists/arrays without touching the class'),
  q('hashset-duplicates', 'Collections', 'How does HashSet detect duplicates?', 'set',
    'Backed internally by a HashMap (value = dummy object)',
    'add() checks map.put() result; uses hashCode() then equals()',
    'Mutable objects used as elements can get "lost"',
    'TreeSet keeps elements sorted using compareTo/compare instead'),

  // ---- Exceptions ----
  q('checked-vs-unchecked', 'Exceptions', 'Checked vs unchecked exceptions?', 'exceptions',
    'Checked: compile-time enforced handling (IOException, SQLException), extend Exception',
    'Unchecked: RuntimeException subclasses (NPE, ArrayIndexOutOfBounds)',
    'Error: serious JVM problems (OutOfMemoryError), not meant to be caught',
    'Choose checked when caller can realistically recover'),
  q('throw-vs-throws-finally', 'Exceptions', 'Difference between throw, throws and finally?',
    'exceptions',
    'throw: statement that raises an exception object',
    'throws: method declaration listing possible exceptions',
    'finally: block that runs whether or not an exception occurred (resource cleanup)',
    'finally runs even after return, except System.exit() / JVM crash'),
  q('try-with-resources', 'Exceptions', 'What is try-with-resources?',
    'exceptions',
    'Auto-closes resources implementing AutoCloseable',
    'Replaces verbose finally blocks',
    'Suppressed exceptions preserved via getSuppressed()',
    'Preferred over manual close() since Java 7'),

  // ---- Java 8 ----
  q('lambda-functional-interface', 'Java 8', 'What is a lambda expression and its link to functional interfaces?',
    'lambdas',
    'Concise implementation of a single-abstract-method interface',
    'Built-in interfaces: Predicate<T>, Function<T,R>, Consumer<T>, Supplier<T>',
    'Can replace anonymous inner classes',
    'Effectively final locals can be captured'),
  q('stream-api-basics', 'Java 8', 'Explain the Streams API and intermediate vs terminal operations.',
    'streams',
    'Declarative pipeline over a data source: filter → map → collect',
    'Intermediate ops are lazy (filter, map, sorted, distinct)',
    'Terminal ops trigger execution (collect, forEach, reduce, count)',
    'Streams are single-use; parallelStream() for concurrency'),
  q('optional-usage', 'Java 8', 'What problem does Optional solve?',
    'optional',
    'Explicitly models "may be absent" in return types',
    'ofNullable / orElse / orElseThrow / ifPresent chain safely',
    'Avoids NullPointerException and null-check noise',
    'Not recommended for fields or parameters'),

  // ---- Multithreading ----
  q('thread-vs-runnable', 'Multithreading', 'Thread class vs Runnable interface — which and why?',
    'threads-basics',
    'Runnable separates task from threading mechanism',
    'Extending Thread blocks your only inheritance slot',
    'Prefer Runnable + new Thread(task) or executor.submit(task)',
    'Always call start(), never run(), to actually spawn a thread'),
  q('race-condition-sync', 'Multithreading', 'What is a race condition and how does synchronized help?',
    'synchronization',
    'Race: correctness depends on interleaving (e.g., counter++)',
    '++ is read-modify-write, three non-atomic steps',
    'synchronized gives mutual exclusion + visibility on a monitor lock',
    'Alternatives: AtomicInteger, locks, concurrent collections'),
  q('sleep-vs-wait', 'Multithreading', 'Difference between sleep() and wait()?',
    'threads-basics',
    'sleep(): Thread static, keeps locks, waits for time',
    'wait(): Object method, releases the monitor lock, waits for notify()/notifyAll()',
    'wait()/notify() must be called inside synchronized context',
    'join() waits for another thread to finish'),
];

export function getInterviewQuestion(id: string): InterviewQuestion | undefined {
  return INTERVIEW_QUESTIONS.find((x) => x.id === id);
}
