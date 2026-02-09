
export enum View {
  DASHBOARD = 'DASHBOARD',
  FLASHCARDS = 'FLASHCARDS',
  TESTS = 'TESTS',
  MY_EXAMS = 'MY_EXAMS',
  AI_ASSISTANT = 'AI_ASSISTANT',
  SETTINGS = 'SETTINGS'
}

export interface ExamQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface SavedExam {
  id: string;
  name: string;
  date: string;
  questions: ExamQuestion[];
}

export interface SimulationHistoryItem {
  id: string;
  topic: string;
  date: string;
  score: number;
  totalQuestions: number;
  questions: ExamQuestion[];
  userResults: { question: string; correct: boolean; explanation: string; userSelected: string | null }[];
  analysis: string | null;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  nextReviewDate: string; // ISO string
  interval: number; // Days until next review
  easeFactor: number; // Difficulty multiplier
  recallStrength: number; // 0-100 score
}

export interface TopicProgress {
  topic: string;
  masteryLevel: number; 
  recallStatus: 'Stable' | 'Guarded' | 'Critical';
  lastStudied: string;
  nextReviewDue: string;
}

export interface UserStats {
  weeklyHours: number[];
  totalSessions: number;
  averageTestScore: number;
  cardsDueToday: number;
  dailyGoalProgress: number; // 0-100
}
