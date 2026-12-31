import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-helium';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export interface ApiFailure {
  status: number;
  code: string;
  message: string;
}

export function classifyGeminiError(err: unknown): ApiFailure {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('unauthorized')) {
    return {
      status: 503,
      code: 'KEY_CONFIG_ISSUE',
      message: 'The AI service credentials could not be validated. Check the configured API key in Settings > Secrets and try again.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      message: 'AI usage quota was temporarily reached. Wait a moment and retry, or check billing quota in Settings > Secrets.',
    };
  }
  if (lower.includes('timeout') || lower.includes('econnreset') || lower.includes('fetch failed')) {
    return {
      status: 504,
      code: 'NETWORK_TIMEOUT',
      message: 'The AI service took too long to respond. Please retry your request.',
    };
  }
  return {
    status: 502,
    code: 'AI_UPSTREAM_ERROR',
    message: 'Unable to reach the AI tutor right now. Please retry in a moment.',
  };
}

export async function runWithRetry<T>(fn: () => Promise<T>, attempts = 2): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('timeout') || msg.includes('econnreset');
      if (!isTransient || i === attempts - 1) throw err;
      await new Promise((r) => setTimeout(r, 450 * (i + 1)));
    }
  }
  throw lastError;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function generateTutorReply(params: {
  history: ChatTurn[];
  subjectName: string;
  style: string;
  studentLevel: string;
}): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const systemInstruction = [
    `You are LEAP Scholar, a calm, patient, accurate AI learning assistant supporting UN SDG 4 (Quality Education).`,
    `Current student level: ${params.studentLevel}.`,
    `Active subject context: ${params.subjectName}.`,
    `Preferred explanation style: ${params.style}.`,
    `Guidelines:`,
    `- Give clear, structured educational explanations tailored to the chosen style.`,
    `- When helpful, use short headings, bullet steps, clean Markdown code blocks, or concise math notation.`,
    `- Include a quick real-world example or intuition check so concepts stick.`,
    `- End with 1 short suggested follow-up question or practice prompt the student can ask next.`,
    `- Keep tone encouraging, direct, and free of filler phrases.`,
  ].join('\n');

  const inputBlocks = params.history.slice(-10).map((turn) => {
    if (turn.role === 'user') {
      return {
        type: 'user_input' as const,
        content: [{ type: 'text' as const, text: turn.content }],
      };
    }
    return {
      type: 'model_output' as const,
      content: [{ type: 'text' as const, text: turn.content }],
    };
  });

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL,
      input: inputBlocks,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    })
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Empty response received from model');
  }
  return text;
}

export interface ConceptExplanationResult {
  topic: string;
  summary: string;
  analogy: string;
  steps: string[];
  commonMistake: string;
  selfCheck: string;
}

export async function generateConceptExplanation(params: {
  topic: string;
  subjectName: string;
  level: string;
}): Promise<ConceptExplanationResult> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const prompt = `Explain the topic "${params.topic}" in the subject "${params.subjectName}" at the level: "${params.level}".
Provide a crystal-clear breakdown designed to help a student truly understand the concept rather than memorize it.`;

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL,
      input: prompt,
      system_instruction:
        'You are a master educator who simplifies complex academic topics into memorable, accurate explanations. Return strictly valid JSON matching the requested schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            topic: { type: 'string', description: 'Refined topic title.' },
            summary: { type: 'string', description: 'Clear 2-3 sentence plain-language core explanation.' },
            analogy: { type: 'string', description: 'Memorable everyday analogy that mirrors the concept.' },
            steps: {
              type: 'array',
              items: { type: 'string' },
              description: '4 to 5 concise sequential mental-model steps.',
            },
            commonMistake: { type: 'string', description: 'One common misconception students make and how to avoid it.' },
            selfCheck: { type: 'string', description: 'One short reflection or mini-question the student can try right away.' },
          },
          required: ['topic', 'summary', 'analogy', 'steps', 'commonMistake', 'selfCheck'],
        },
      },
    })
  );

  const raw = interaction.output_text?.trim() || '{}';
  const parsed = JSON.parse(raw) as ConceptExplanationResult;
  return {
    topic: parsed.topic || params.topic,
    summary: parsed.summary || '',
    analogy: parsed.analogy || '',
    steps: Array.isArray(parsed.steps) ? parsed.steps.slice(0, 6) : [],
    commonMistake: parsed.commonMistake || '',
    selfCheck: parsed.selfCheck || '',
  };
}

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subtopic: string;
}

export async function generateQuizQuestions(params: {
  subjectName: string;
  topic: string;
  difficulty: string;
  count: number;
}): Promise<QuizQuestionItem[]> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const prompt = `Generate exactly ${params.count} multiple-choice practice questions for a student.
Subject: ${params.subjectName}
Topic: ${params.topic}
Difficulty: ${params.difficulty}
Each question must have 4 distinct plausible options, exactly 1 correct answer (0-indexed correctIndex from 0 to 3), a clear concise explanation of why it is correct, and a short 2-3 word subtopic label.`;

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL,
      input: prompt,
      system_instruction:
        'You are an experienced academic assessment writer. Generate accurate, unambiguous multiple-choice questions that test understanding, not trivia. Return strictly valid JSON matching the schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              question: { type: 'string' },
              options: {
                type: 'array',
                items: { type: 'string' },
              },
              correctIndex: { type: 'integer' },
              explanation: { type: 'string' },
              subtopic: { type: 'string' },
            },
            required: ['id', 'question', 'options', 'correctIndex', 'explanation', 'subtopic'],
          },
        },
      },
    })
  );

  const raw = interaction.output_text?.trim() || '[]';
  const parsed = JSON.parse(raw) as QuizQuestionItem[];
  return parsed.slice(0, params.count).map((q, idx) => ({
    id: q.id || `q-${idx + 1}`,
    question: q.question,
    options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
    correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
    explanation: q.explanation || '',
    subtopic: q.subtopic || params.topic,
  }));
}

export interface GeneratedRecommendation {
  subjectId: string;
  title: string;
  reason: string;
  actionType: 'tutor' | 'explainer' | 'quiz';
  priority: 'High' | 'Medium' | 'Low';
  topic: string;
  estimatedMinutes: number;
}

export async function generatePersonalizedRecommendations(context: {
  studentLevel: string;
  focusSubjects: string[];
  weakTopics: string[];
  incompleteModules: Array<{ subjectId: string; title: string }>;
  averageScore: number;
}): Promise<GeneratedRecommendation[]> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const prompt = `Create exactly 4 personalized, actionable study recommendations for this student:
Level: ${context.studentLevel}
Focus Subject IDs: ${context.focusSubjects.join(', ') || 'cs, data-ai, math'}
Recent Weak Topics from Quizzes: ${context.weakTopics.join(', ') || 'None logged yet'}
Average Quiz Score: ${context.averageScore}%
Sample Incomplete Modules: ${context.incompleteModules.map((m) => `[${m.subjectId}] ${m.title}`).join('; ')}

Use only valid subjectId values from: cs, data-ai, math, physics, biology, comm.
Use only valid actionType values from: tutor, explainer, quiz.
Use only valid priority values from: High, Medium, Low.`;

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: MODEL,
      input: prompt,
      system_instruction:
        'You are a personalized learning advisor. Produce concise, realistic study next-steps grounded in the student’s actual progress data. Return strictly valid JSON.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              subjectId: { type: 'string' },
              title: { type: 'string' },
              reason: { type: 'string' },
              actionType: { type: 'string' },
              priority: { type: 'string' },
              topic: { type: 'string' },
              estimatedMinutes: { type: 'integer' },
            },
            required: ['subjectId', 'title', 'reason', 'actionType', 'priority', 'topic', 'estimatedMinutes'],
          },
        },
      },
    })
  );

  const validSubjects = new Set(['cs', 'data-ai', 'math', 'physics', 'biology', 'comm']);
  const validActions = new Set(['tutor', 'explainer', 'quiz']);
  const validPriorities = new Set(['High', 'Medium', 'Low']);

  const raw = interaction.output_text?.trim() || '[]';
  const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;

  return parsed.slice(0, 4).map((r) => ({
    subjectId: validSubjects.has(String(r.subjectId)) ? String(r.subjectId) : 'cs',
    title: String(r.title || 'Review Core Concept').slice(0, 90),
    reason: String(r.reason || 'Recommended based on your current study plan.').slice(0, 180),
    actionType: (validActions.has(String(r.actionType)) ? String(r.actionType) : 'explainer') as 'tutor' | 'explainer' | 'quiz',
    priority: (validPriorities.has(String(r.priority)) ? String(r.priority) : 'Medium') as 'High' | 'Medium' | 'Low',
    topic: String(r.topic || 'Core concepts').slice(0, 100),
    estimatedMinutes: Math.min(60, Math.max(5, Number(r.estimatedMinutes) || 15)),
  }));
}
