import type { PracticeProblem } from './learning';
export interface ProblemNote { problem_slug:string; approach:string; mistake:string; edge_case:string; takeaway:string; confidence:number; updated_at:string }
export interface ProblemReview { problem_slug:string; due_at:string; stage:number; confidence:number; reviewed_at:string|null; problem:PracticeProblem }
export interface CodingAttempt { id:string; problem_slug:string; started_at:string; duration_minutes:number; finished_at:string|null; hints_used:number|null; confidence:number|null; outcome:string|null; reflection:string; problem:PracticeProblem }
export interface PracticeData {
  day:string; week:string; timeZone:string; topics:string[];
  queue:(PracticeProblem & {reason:string;review:boolean})[];
  notes:(ProblemNote & {problem:PracticeProblem})[];
  selectedNote:ProblemNote|null; selectedProblem:PracticeProblem|null;
  reviews:ProblemReview[]; reviewCount:number;
  attempts:CodingAttempt[]; activeAttempt:CodingAttempt|null;
  goals:{solve_target:number;topic_target:number;solved:number;topics:number};
}
