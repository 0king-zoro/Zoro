export type ViewId =
  | 'overview'
  | 'tutor'
  | 'explainer'
  | 'quiz'
  | 'subjects'
  | 'progress'
  | 'docs';

export interface StudentProfile {
  name: string;
  program: string;
  gradeLevel: string;
  dailyGoalMinutes: number;
  focusSubjects: string[];
  updatedAt: string;
}

export interface SubjectModule {
  id: string;
  subjectId: string;
  title: string;
  summary: string;
  keyConcepts: string;
  durationMinutes: number;
  completed: boolean;
  completedAt: string | null;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
  difficulty: string;
  coverKey: string;
  estimatedHours: number;
  modules: SubjectModule[];
}

export interface ChatMessage {
  id: number;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  subjectId: string;
  style: string;
  bookmarked: boolean;
  createdAt: string;
}

export interface SavedExplanation {
  id: number;
  topic: string;
  subjectId: string;
  level: string;
  summary: string;
  analogy: string;
  steps: string[];
  commonMistake: string;
  selfCheck: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subtopic: string;
}

export interface QuizAttempt {
  id: number;
  subjectId: string;
  topic: string;
  difficulty: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  durationSeconds: number;
  weakTopics: string[];
  createdAt: string;
}

export interface StudySession {
  id: number;
  subjectId: string;
  activityType: string;
  topic: string;
  minutes: number;
  sessionDate: string;
  createdAt: string;
}

export interface Recommendation {
  id: number;
  subjectId: string;
  title: string;
  reason: string;
  actionType: 'tutor' | 'explainer' | 'quiz';
  priority: 'High' | 'Medium' | 'Low';
  topic: string;
  estimatedMinutes: number;
  createdAt: string;
}

export interface DashboardData {
  profile: StudentProfile;
  subjects: Subject[];
  quizzes: QuizAttempt[];
  sessions: StudySession[];
  recommendations: Recommendation[];
  explanations: SavedExplanation[];
  chatMessages: ChatMessage[];
}

export interface LaunchContext {
  subjectId?: string;
  topic?: string;
}
