export type DifficultyLevel = 'Basic' | 'Intermediate' | 'Advanced';

export interface Exercise {
  id: string;
  type: 'multiple-choice' | 'translation' | 'listening-visual';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  audioTarget: string;
  translationTarget?: string;
  points: number;
}

export interface WordExplanation {
  word: string;
  phonetics: string;
  translation: string;
  definition: string;
  mnemonic: string;
  examples: Array<{ english: string; portuguese: string }>;
  pronunciationTips: string;
}

export interface SavedWord extends WordExplanation {
  savedAt: string;
}

export interface UserProgress {
  level: DifficultyLevel;
  xp: number;
  streak: number;
  lastStudyDate: string | null;
  completedSessions: number;
  savedWordsCount: number;
  unlockedAchievements: string[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  requirement: string;
  badgeIcon: string;
  xpBonus: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
