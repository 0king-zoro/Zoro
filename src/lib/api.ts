import type {
  ChatMessage,
  DashboardData,
  QuizAttempt,
  QuizQuestion,
  Recommendation,
  SavedExplanation,
  StudentProfile,
  StudySession,
} from '../types/learning';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export const api = {
  getDashboard: () => requestJson<DashboardData>('/api/dashboard'),

  updateProfile: (profile: Pick<StudentProfile, 'name' | 'program' | 'gradeLevel' | 'dailyGoalMinutes' | 'focusSubjects'>) =>
    requestJson<StudentProfile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    }),

  toggleModule: (moduleId: string) =>
    requestJson<{ id: string; completed: boolean; completedAt: string | null }>(
      `/api/modules/${encodeURIComponent(moduleId)}/toggle`,
      { method: 'PATCH' }
    ),

  sendChat: (payload: { message: string; subjectId: string; style: string; sessionId?: string }) =>
    requestJson<{ userMessage: ChatMessage; assistantMessage: ChatMessage }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleBookmark: (messageId: number) =>
    requestJson<{ id: number; bookmarked: boolean }>(`/api/chat/${messageId}/bookmark`, {
      method: 'PATCH',
    }),

  clearChat: (sessionId = 'default') =>
    requestJson<{ ok: boolean }>(`/api/chat?sessionId=${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    }),

  explainConcept: (payload: { topic: string; subjectId: string; level: string }) =>
    requestJson<SavedExplanation>('/api/explain', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteExplanation: (id: number) =>
    requestJson<{ ok: boolean }>(`/api/explanations/${id}`, { method: 'DELETE' }),

  generateQuiz: (payload: { subjectId: string; topic: string; difficulty: string; count: number }) =>
    requestJson<{ subjectId: string; topic: string; difficulty: string; questions: QuizQuestion[] }>(
      '/api/quiz/generate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  saveQuizAttempt: (payload: {
    subjectId: string;
    topic: string;
    difficulty: string;
    totalQuestions: number;
    correctAnswers: number;
    durationSeconds: number;
    weakTopics: string[];
    questions: QuizQuestion[];
  }) =>
    requestJson<QuizAttempt>('/api/quiz/attempts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  refreshRecommendations: () =>
    requestJson<Recommendation[]>('/api/recommendations/refresh', { method: 'POST' }),

  dismissRecommendation: (id: number) =>
    requestJson<{ ok: boolean }>(`/api/recommendations/${id}`, { method: 'DELETE' }),

  logStudySession: (payload: {
    subjectId: string;
    activityType: string;
    topic: string;
    minutes: number;
    sessionDate: string;
  }) =>
    requestJson<StudySession>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
