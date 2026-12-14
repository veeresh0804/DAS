// Java Placement OS — company-specific preparation profiles (spec feature #21).

import type { CompanyProfile } from '@/lib/analytics/javaOS';
import type { JavaModule } from '@/lib/curriculum/javaRoadmap';

const c = (
  id: string,
  name: string,
  style: string,
  focusModules: JavaModule[],
  interviewCategories: string[],
  notes: string[]
): CompanyProfile => ({ id, name, style, focusModules, interviewCategories, notes });

export const COMPANIES: CompanyProfile[] = [
  c(
    'tcs',
    'TCS / Wipro / Cognizant',
    'Service-based · aptitude + basics-heavy technical round',
    ['Core Fundamentals', 'OOP', 'Exceptions'],
    ['Core Java', 'OOP', 'Strings'],
    [
      'Expect direct definition questions: OOP pillars, String immutability, exception hierarchy',
      'Simple programs: palindrome, factorial, pattern printing, array reversal',
      'Write clean code on paper/compiler without IDE autocomplete',
    ]
  ),
  c(
    'infosys',
    'Infosys',
    'Service-based · stronger DSA + pseudocode rounds',
    ['Core Fundamentals', 'Collections', 'Java 8+'],
    ['Core Java', 'Collections', 'Java 8'],
    [
      'Pseudocode and output-prediction questions are common — practice the Concept Sandbox',
      'Know Arrays, Strings and HashMap cold',
      'Streams/lambdas appear in system-design-lite discussions for some roles',
    ]
  ),
  c(
    'accenture-capgemini',
    'Accenture / Capgemini',
    'Service-based · mixed technical + communication screening',
    ['Core Fundamentals', 'OOP', 'Common APIs'],
    ['Core Java', 'OOP', 'Exceptions'],
    [
      'Communication and structured explanations matter as much as syntax',
      'Practice the 30-second explanation format for each core topic',
      'Basic SQL often combined with Java in the same round',
    ]
  ),
  c(
    'product-mid',
    'Mid-tier Product Companies',
    'Product-based · 2–3 coding rounds + Java depth',
    ['Collections', 'OOP', 'Java 8+', 'Multithreading'],
    ['Collections', 'JVM', 'Multithreading', 'Java 8'],
    [
      'HashMap internals, equals/hashCode contract and Comparable vs Comparator are near-guaranteed',
      'Medium LeetCode-level DSA, usually arrays/strings/hashing/trees',
      'Expect follow-up chains: "why is this O(1)?", "what breaks with a bad hashCode?"',
    ]
  ),
  c(
    'product-top',
    'Top Product / FAANG-adjacent',
    'Product-based · hard DSA + system fundamentals',
    ['Collections', 'Generics', 'Multithreading'],
    ['Collections', 'Multithreading', 'JVM', 'Java 8'],
    [
      'Hard DSA across graphs/DP/heaps — the Java roadmap alone will not cover this; pair with full DSA prep',
      'Concurrency primitives (synchronized, ConcurrentHashMap) and memory model basics',
      'JVM internals: GC, heap/stack, classloading may surface in senior-leaning loops',
    ]
  ),
];

export function getCompany(id: string): CompanyProfile | undefined {
  return COMPANIES.find((x) => x.id === id);
}
