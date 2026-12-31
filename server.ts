import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { getDb, persistDb, queryAll, queryOne } from './server/db.ts';
import {
  classifyGeminiError,
  generateConceptExplanation,
  generatePersonalizedRecommendations,
  generateQuizQuestions,
  generateTutorReply,
} from './server/gemini.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Initialize SQLite database eagerly
  await getDb();

  // ---- Health / Status ----
  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      const db = await getDb();
      const modulesCount = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM subject_modules');
      res.json({
        ok: true,
        database: 'sqlite',
        modules: modulesCount?.count ?? 0,
        aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Database error' });
    }
  });

  // ---- Bootstrap Dashboard State ----
  app.get('/api/dashboard', async (_req: Request, res: Response) => {
    try {
      const db = await getDb();
      const profileRow = queryOne<Record<string, unknown>>(db, 'SELECT * FROM student_profile WHERE id = 1');
      const subjects = queryAll<Record<string, unknown>>(db, 'SELECT * FROM subjects ORDER BY sort_order ASC');
      const modules = queryAll<Record<string, unknown>>(db, 'SELECT * FROM subject_modules ORDER BY sort_order ASC');
      const quizzes = queryAll<Record<string, unknown>>(db, 'SELECT * FROM quiz_attempts ORDER BY created_at DESC LIMIT 50');
      const sessions = queryAll<Record<string, unknown>>(db, 'SELECT * FROM study_sessions ORDER BY session_date DESC, id DESC LIMIT 120');
      const recommendations = queryAll<Record<string, unknown>>(db, 'SELECT * FROM recommendations WHERE dismissed = 0 ORDER BY CASE priority WHEN \'High\' THEN 1 WHEN \'Medium\' THEN 2 ELSE 3 END, id DESC');
      const explanations = queryAll<Record<string, unknown>>(db, 'SELECT * FROM saved_explanations ORDER BY id DESC LIMIT 20');
      const chatMessages = queryAll<Record<string, unknown>>(db, 'SELECT * FROM chat_messages ORDER BY id ASC LIMIT 200');

      const profile = profileRow
        ? {
            name: String(profileRow.name),
            program: String(profileRow.program),
            gradeLevel: String(profileRow.grade_level),
            dailyGoalMinutes: Number(profileRow.daily_goal_minutes),
            focusSubjects: safeParseArray(String(profileRow.focus_subjects)),
            updatedAt: String(profileRow.updated_at),
          }
        : null;

      res.json({
        profile,
        subjects: subjects.map((s) => ({
          id: String(s.id),
          name: String(s.name),
          code: String(s.code),
          description: String(s.description),
          difficulty: String(s.difficulty),
          coverKey: String(s.cover_key),
          estimatedHours: Number(s.estimated_hours),
          modules: modules
            .filter((m) => String(m.subject_id) === String(s.id))
            .map((m) => ({
              id: String(m.id),
              subjectId: String(m.subject_id),
              title: String(m.title),
              summary: String(m.summary),
              keyConcepts: String(m.key_concepts),
              durationMinutes: Number(m.duration_minutes),
              completed: Boolean(m.completed),
              completedAt: m.completed_at ? String(m.completed_at) : null,
            })),
        })),
        quizzes: quizzes.map((q) => ({
          id: Number(q.id),
          subjectId: String(q.subject_id),
          topic: String(q.topic),
          difficulty: String(q.difficulty),
          totalQuestions: Number(q.total_questions),
          correctAnswers: Number(q.correct_answers),
          scorePercent: Number(q.score_percent),
          durationSeconds: Number(q.duration_seconds),
          weakTopics: safeParseArray(String(q.weak_topics_json)),
          createdAt: String(q.created_at),
        })),
        sessions: sessions.map((s) => ({
          id: Number(s.id),
          subjectId: String(s.subject_id),
          activityType: String(s.activity_type),
          topic: String(s.topic),
          minutes: Number(s.minutes),
          sessionDate: String(s.session_date),
          createdAt: String(s.created_at),
        })),
        recommendations: recommendations.map((r) => ({
          id: Number(r.id),
          subjectId: String(r.subject_id),
          title: String(r.title),
          reason: String(r.reason),
          actionType: String(r.action_type),
          priority: String(r.priority),
          topic: String(r.topic),
          estimatedMinutes: Number(r.estimated_minutes),
          createdAt: String(r.created_at),
        })),
        explanations: explanations.map((e) => ({
          id: Number(e.id),
          topic: String(e.topic),
          subjectId: String(e.subject_id),
          level: String(e.level),
          summary: String(e.summary),
          analogy: String(e.analogy),
          steps: safeParseArray(String(e.steps_json)),
          commonMistake: String(e.common_mistake),
          selfCheck: String(e.self_check),
          createdAt: String(e.created_at),
        })),
        chatMessages: chatMessages.map((c) => ({
          id: Number(c.id),
          sessionId: String(c.session_id),
          role: String(c.role),
          content: String(c.content),
          subjectId: c.subject_id ? String(c.subject_id) : 'cs',
          style: c.style ? String(c.style) : 'Clear & Step-by-Step',
          bookmarked: Boolean(c.bookmarked),
          createdAt: String(c.created_at),
        })),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load dashboard data' });
    }
  });

  // ---- Student Profile Update ----
  app.put('/api/profile', async (req: Request, res: Response) => {
    try {
      const name = String(req.body?.name || '').trim().slice(0, 80);
      const program = String(req.body?.program || 'Lenovo LEAP Capstone Track').trim().slice(0, 100);
      const gradeLevel = String(req.body?.gradeLevel || '').trim().slice(0, 60);
      const dailyGoalMinutes = Math.min(360, Math.max(15, Number(req.body?.dailyGoalMinutes) || 60));
      const focusSubjects = Array.isArray(req.body?.focusSubjects)
        ? req.body.focusSubjects.map((s: unknown) => String(s)).slice(0, 6)
        : ['cs'];

      if (!name || !gradeLevel) {
        res.status(400).json({ error: 'Name and academic level are required.' });
        return;
      }

      const db = await getDb();
      const now = new Date().toISOString();
      db.run(
        `UPDATE student_profile
         SET name = ?, program = ?, grade_level = ?, daily_goal_minutes = ?, focus_subjects = ?, updated_at = ?
         WHERE id = 1`,
        [name, program, gradeLevel, dailyGoalMinutes, JSON.stringify(focusSubjects), now]
      );
      persistDb();

      res.json({ name, program, gradeLevel, dailyGoalMinutes, focusSubjects, updatedAt: now });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update profile' });
    }
  });

  // ---- Toggle Subject Module Completion ----
  app.patch('/api/modules/:id/toggle', async (req: Request, res: Response) => {
    try {
      const moduleId = String(req.params.id || '').trim();
      const db = await getDb();
      const mod = queryOne<Record<string, unknown>>(db, 'SELECT * FROM subject_modules WHERE id = ?', [moduleId]);
      if (!mod) {
        res.status(404).json({ error: 'Module not found.' });
        return;
      }
      const nextCompleted = mod.completed ? 0 : 1;
      const now = new Date().toISOString();
      db.run('UPDATE subject_modules SET completed = ?, completed_at = ? WHERE id = ?', [
        nextCompleted,
        nextCompleted ? now : null,
        moduleId,
      ]);

      if (nextCompleted) {
        db.run(
          `INSERT INTO study_sessions (subject_id, activity_type, topic, minutes, session_date, created_at)
           VALUES (?, 'Module', ?, ?, ?, ?)`,
          [String(mod.subject_id), String(mod.title), Number(mod.duration_minutes) || 25, now.slice(0, 10), now]
        );
      }

      persistDb();
      res.json({ id: moduleId, completed: Boolean(nextCompleted), completedAt: nextCompleted ? now : null });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update module' });
    }
  });

  // ---- AI Tutor Chat ----
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const message = String(req.body?.message || '').trim().slice(0, 2000);
      const subjectId = String(req.body?.subjectId || 'cs').trim();
      const style = String(req.body?.style || 'Clear & Step-by-Step').trim().slice(0, 60);
      const sessionId = String(req.body?.sessionId || 'default').trim().slice(0, 40);

      if (!message) {
        res.status(400).json({ error: 'Please enter a question before sending.' });
        return;
      }

      const db = await getDb();
      const subject = queryOne<{ name: string }>(db, 'SELECT name FROM subjects WHERE id = ?', [subjectId]);
      const profile = queryOne<{ grade_level: string }>(db, 'SELECT grade_level FROM student_profile WHERE id = 1');

      const prior = queryAll<{ role: string; content: string }>(
        db,
        'SELECT role, content FROM chat_messages WHERE session_id = ? ORDER BY id DESC LIMIT 8',
        [sessionId]
      ).reverse();

      const now = new Date().toISOString();
      db.run(
        `INSERT INTO chat_messages (session_id, role, content, subject_id, style, bookmarked, created_at)
         VALUES (?, 'user', ?, ?, ?, 0, ?)`,
        [sessionId, message, subjectId, style, now]
      );
      const userIdRow = queryOne<{ id: number }>(db, 'SELECT last_insert_rowid() as id');
      persistDb();

      const replyText = await generateTutorReply({
        history: [...prior.map((p) => ({ role: p.role as 'user' | 'assistant', content: p.content })), { role: 'user', content: message }],
        subjectName: subject?.name || 'General Studies',
        style,
        studentLevel: profile?.grade_level || 'Undergraduate',
      });

      const assistantNow = new Date().toISOString();
      db.run(
        `INSERT INTO chat_messages (session_id, role, content, subject_id, style, bookmarked, created_at)
         VALUES (?, 'assistant', ?, ?, ?, 0, ?)`,
        [sessionId, replyText, subjectId, style, assistantNow]
      );
      const assistantIdRow = queryOne<{ id: number }>(db, 'SELECT last_insert_rowid() as id');

      // Log short study session for AI Tutor engagement
      db.run(
        `INSERT INTO study_sessions (subject_id, activity_type, topic, minutes, session_date, created_at)
         VALUES (?, 'AI Tutor', ?, 10, ?, ?)`,
        [subjectId, message.slice(0, 60), assistantNow.slice(0, 10), assistantNow]
      );

      persistDb();

      res.json({
        userMessage: {
          id: userIdRow?.id ?? Date.now(),
          sessionId,
          role: 'user',
          content: message,
          subjectId,
          style,
          bookmarked: false,
          createdAt: now,
        },
        assistantMessage: {
          id: assistantIdRow?.id ?? Date.now() + 1,
          sessionId,
          role: 'assistant',
          content: replyText,
          subjectId,
          style,
          bookmarked: false,
          createdAt: assistantNow,
        },
      });
    } catch (err) {
      const failure = classifyGeminiError(err);
      res.status(failure.status).json({ error: failure.message, code: failure.code });
    }
  });

  app.patch('/api/chat/:id/bookmark', async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const db = await getDb();
      const row = queryOne<{ bookmarked: number }>(db, 'SELECT bookmarked FROM chat_messages WHERE id = ?', [id]);
      if (!row) {
        res.status(404).json({ error: 'Message not found.' });
        return;
      }
      const next = row.bookmarked ? 0 : 1;
      db.run('UPDATE chat_messages SET bookmarked = ? WHERE id = ?', [next, id]);
      persistDb();
      res.json({ id, bookmarked: Boolean(next) });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to toggle bookmark' });
    }
  });

  app.delete('/api/chat', async (req: Request, res: Response) => {
    try {
      const sessionId = String(req.query.sessionId || 'default');
      const db = await getDb();
      db.run('DELETE FROM chat_messages WHERE session_id = ?', [sessionId]);
      const now = new Date().toISOString();
      db.run(
        `INSERT INTO chat_messages (session_id, role, content, subject_id, style, bookmarked, created_at)
         VALUES (?, 'assistant', ?, 'cs', 'Clear & Step-by-Step', 0, ?)`,
        [sessionId, 'Conversation cleared. What topic would you like to work on next?', now]
      );
      persistDb();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to reset chat' });
    }
  });

  // ---- Simple Concept Explainer ----
  app.post('/api/explain', async (req: Request, res: Response) => {
    try {
      const topic = String(req.body?.topic || '').trim().slice(0, 140);
      const subjectId = String(req.body?.subjectId || 'cs').trim();
      const level = String(req.body?.level || 'Beginner / Plain Language').trim().slice(0, 60);

      if (!topic) {
        res.status(400).json({ error: 'Please enter a concept to explain.' });
        return;
      }

      const db = await getDb();
      const subject = queryOne<{ name: string }>(db, 'SELECT name FROM subjects WHERE id = ?', [subjectId]);

      const result = await generateConceptExplanation({
        topic,
        subjectName: subject?.name || 'General Studies',
        level,
      });

      const now = new Date().toISOString();
      db.run(
        `INSERT INTO saved_explanations (topic, subject_id, level, summary, analogy, steps_json, common_mistake, self_check, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          result.topic,
          subjectId,
          level,
          result.summary,
          result.analogy,
          JSON.stringify(result.steps),
          result.commonMistake,
          result.selfCheck,
          now,
        ]
      );
      const idRow = queryOne<{ id: number }>(db, 'SELECT last_insert_rowid() as id');

      db.run(
        `INSERT INTO study_sessions (subject_id, activity_type, topic, minutes, session_date, created_at)
         VALUES (?, 'Explainer', ?, 12, ?, ?)`,
        [subjectId, result.topic.slice(0, 60), now.slice(0, 10), now]
      );

      persistDb();

      res.json({
        id: idRow?.id ?? Date.now(),
        subjectId,
        level,
        ...result,
        createdAt: now,
      });
    } catch (err) {
      const failure = classifyGeminiError(err);
      res.status(failure.status).json({ error: failure.message, code: failure.code });
    }
  });

  app.delete('/api/explanations/:id', async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const db = await getDb();
      db.run('DELETE FROM saved_explanations WHERE id = ?', [id]);
      persistDb();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete explanation' });
    }
  });

  // ---- Quiz Generator & Attempt Saving ----
  app.post('/api/quiz/generate', async (req: Request, res: Response) => {
    try {
      const subjectId = String(req.body?.subjectId || 'cs').trim();
      const topic = String(req.body?.topic || '').trim().slice(0, 140);
      const difficulty = ['Easy', 'Medium', 'Hard'].includes(String(req.body?.difficulty))
        ? String(req.body.difficulty)
        : 'Medium';
      const count = Math.min(8, Math.max(3, Number(req.body?.count) || 5));

      if (!topic) {
        res.status(400).json({ error: 'Please specify a topic for the quiz.' });
        return;
      }

      const db = await getDb();
      const subject = queryOne<{ name: string }>(db, 'SELECT name FROM subjects WHERE id = ?', [subjectId]);

      const questions = await generateQuizQuestions({
        subjectName: subject?.name || 'General Studies',
        topic,
        difficulty,
        count,
      });

      res.json({ subjectId, topic, difficulty, questions });
    } catch (err) {
      const failure = classifyGeminiError(err);
      res.status(failure.status).json({ error: failure.message, code: failure.code });
    }
  });

  app.post('/api/quiz/attempts', async (req: Request, res: Response) => {
    try {
      const subjectId = String(req.body?.subjectId || 'cs').trim();
      const topic = String(req.body?.topic || 'Practice Quiz').trim().slice(0, 140);
      const difficulty = String(req.body?.difficulty || 'Medium').trim();
      const totalQuestions = Math.max(1, Number(req.body?.totalQuestions) || 1);
      const correctAnswers = Math.min(totalQuestions, Math.max(0, Number(req.body?.correctAnswers) || 0));
      const scorePercent = Math.round((correctAnswers / totalQuestions) * 100);
      const durationSeconds = Math.max(1, Number(req.body?.durationSeconds) || 60);
      const weakTopics = Array.isArray(req.body?.weakTopics)
        ? req.body.weakTopics.map((t: unknown) => String(t).slice(0, 60)).slice(0, 6)
        : [];
      const questions = Array.isArray(req.body?.questions) ? req.body.questions : [];

      const db = await getDb();
      const now = new Date().toISOString();
      db.run(
        `INSERT INTO quiz_attempts (subject_id, topic, difficulty, total_questions, correct_answers, score_percent, duration_seconds, weak_topics_json, questions_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          subjectId,
          topic,
          difficulty,
          totalQuestions,
          correctAnswers,
          scorePercent,
          durationSeconds,
          JSON.stringify(weakTopics),
          JSON.stringify(questions),
          now,
        ]
      );
      const idRow = queryOne<{ id: number }>(db, 'SELECT last_insert_rowid() as id');

      // Also log a study session
      const minutes = Math.max(5, Math.round(durationSeconds / 60));
      db.run(
        `INSERT INTO study_sessions (subject_id, activity_type, topic, minutes, session_date, created_at)
         VALUES (?, 'Quiz', ?, ?, ?, ?)`,
        [subjectId, topic.slice(0, 60), minutes, now.slice(0, 10), now]
      );

      // Automatically surface a high-priority recommendation if weak topics occurred
      if (weakTopics.length > 0 && scorePercent < 80) {
        db.run(
          `INSERT INTO recommendations (subject_id, title, reason, action_type, priority, topic, estimated_minutes, dismissed, created_at)
           VALUES (?, ?, ?, 'explainer', 'High', ?, 15, 0, ?)`,
          [
            subjectId,
            `Strengthen ${weakTopics[0]}`,
            `Missed during your "${topic}" quiz (${scorePercent}%). Review with a plain-language breakdown.`,
            weakTopics[0],
            now,
          ]
        );
      }

      persistDb();

      res.json({
        id: idRow?.id ?? Date.now(),
        subjectId,
        topic,
        difficulty,
        totalQuestions,
        correctAnswers,
        scorePercent,
        durationSeconds,
        weakTopics,
        createdAt: now,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save quiz attempt' });
    }
  });

  // ---- Personalized Recommendations ----
  app.post('/api/recommendations/refresh', async (_req: Request, res: Response) => {
    try {
      const db = await getDb();
      const profile = queryOne<{ grade_level: string; focus_subjects: string }>(
        db,
        'SELECT grade_level, focus_subjects FROM student_profile WHERE id = 1'
      );
      const recentQuizzes = queryAll<{ score_percent: number; weak_topics_json: string }>(
        db,
        'SELECT score_percent, weak_topics_json FROM quiz_attempts ORDER BY id DESC LIMIT 6'
      );
      const incomplete = queryAll<{ subject_id: string; title: string }>(
        db,
        'SELECT subject_id, title FROM subject_modules WHERE completed = 0 LIMIT 8'
      );

      const weakTopics = Array.from(
        new Set(recentQuizzes.flatMap((q) => safeParseArray(q.weak_topics_json)))
      ).slice(0, 6);
      const avgScore = recentQuizzes.length
        ? Math.round(recentQuizzes.reduce((acc, q) => acc + Number(q.score_percent), 0) / recentQuizzes.length)
        : 0;

      const generated = await generatePersonalizedRecommendations({
        studentLevel: profile?.grade_level || 'Undergraduate',
        focusSubjects: safeParseArray(profile?.focus_subjects || '[]'),
        weakTopics,
        incompleteModules: incomplete.map((m) => ({ subjectId: m.subject_id, title: m.title })),
        averageScore: avgScore,
      });

      const now = new Date().toISOString();
      db.run('UPDATE recommendations SET dismissed = 1 WHERE dismissed = 0');
      for (const r of generated) {
        db.run(
          `INSERT INTO recommendations (subject_id, title, reason, action_type, priority, topic, estimated_minutes, dismissed, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
          [r.subjectId, r.title, r.reason, r.actionType, r.priority, r.topic, r.estimatedMinutes, now]
        );
      }
      persistDb();

      const fresh = queryAll<Record<string, unknown>>(
        db,
        'SELECT * FROM recommendations WHERE dismissed = 0 ORDER BY CASE priority WHEN \'High\' THEN 1 WHEN \'Medium\' THEN 2 ELSE 3 END, id DESC'
      );
      res.json(
        fresh.map((r) => ({
          id: Number(r.id),
          subjectId: String(r.subject_id),
          title: String(r.title),
          reason: String(r.reason),
          actionType: String(r.action_type),
          priority: String(r.priority),
          topic: String(r.topic),
          estimatedMinutes: Number(r.estimated_minutes),
          createdAt: String(r.created_at),
        }))
      );
    } catch (err) {
      const failure = classifyGeminiError(err);
      res.status(failure.status).json({ error: failure.message, code: failure.code });
    }
  });

  app.delete('/api/recommendations/:id', async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const db = await getDb();
      db.run('UPDATE recommendations SET dismissed = 1 WHERE id = ?', [id]);
      persistDb();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to dismiss recommendation' });
    }
  });

  // ---- Log Manual Study Session ----
  app.post('/api/sessions', async (req: Request, res: Response) => {
    try {
      const subjectId = String(req.body?.subjectId || 'cs').trim();
      const activityType = String(req.body?.activityType || 'Study').trim().slice(0, 30);
      const topic = String(req.body?.topic || '').trim().slice(0, 100);
      const minutes = Math.min(300, Math.max(5, Number(req.body?.minutes) || 25));
      const sessionDate = String(req.body?.sessionDate || new Date().toISOString().slice(0, 10)).slice(0, 10);

      if (!topic) {
        res.status(400).json({ error: 'Topic is required to log a study session.' });
        return;
      }

      const db = await getDb();
      const now = new Date().toISOString();
      db.run(
        `INSERT INTO study_sessions (subject_id, activity_type, topic, minutes, session_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [subjectId, activityType, topic, minutes, sessionDate, now]
      );
      const idRow = queryOne<{ id: number }>(db, 'SELECT last_insert_rowid() as id');
      persistDb();

      res.json({
        id: idRow?.id ?? Date.now(),
        subjectId,
        activityType,
        topic,
        minutes,
        sessionDate,
        createdAt: now,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to log session' });
    }
  });

  // ---- Serve Vite Dev Middleware or Built Static Dist ----
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LEAP Scholar server running on http://localhost:${PORT}`);
  });
}

function safeParseArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
