export enum PriorityStrategy {
  SMART_BALANCE = 'Smart Balance',
  FASTEST_WINS = 'Fastest Wins',
  HIGH_IMPACT = 'High Impact',
  DEADLINE_DRIVEN = 'Deadline Driven'
}

export interface Task {
  id: string;
  title: string;
  due_date: string; // ISO Date string YYYY-MM-DD
  estimated_hours: number;
  importance: number; // 1-10
  dependencies: string[]; // List of Task IDs that must be completed before this one
}

export interface ScoredTask extends Task {
  score: number;
  explanation: string;
  urgencyLabel: 'Critical' | 'High' | 'Medium' | 'Low';
  daysRemaining: number;
  isBlocked: boolean;
}

export interface AnalysisResult {
  sortedTasks: ScoredTask[];
  circularDependencies: string[][]; // Array of cycles found (list of IDs)
}

export interface AIAdvice {
  summary: string;
  topTip: string;
}