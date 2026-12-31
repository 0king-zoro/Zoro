import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'leap_learning.sqlite');

let dbPromise: Promise<Database> | null = null;
let dbInstance: Database | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function persistDb(): void {
  if (!dbInstance) return;
  ensureDataDir();
  const data = dbInstance.export();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, Buffer.from(data));
  fs.renameSync(tmpFile, DB_FILE);
}

function queryAll<T = Record<string, unknown>>(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): T[] {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows: T[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as T);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function queryOne<T = Record<string, unknown>>(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): T | null {
  const rows = queryAll<T>(db, sql, params);
  return rows[0] ?? null;
}

function initSchema(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS student_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      program TEXT NOT NULL,
      grade_level TEXT NOT NULL,
      daily_goal_minutes INTEGER NOT NULL DEFAULT 60,
      focus_subjects TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      description TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      cover_key TEXT NOT NULL,
      estimated_hours INTEGER NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS subject_modules (
      id TEXT PRIMARY KEY,
      subject_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      key_concepts TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      sort_order INTEGER NOT NULL,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      subject_id TEXT,
      style TEXT,
      bookmarked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_explanations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic TEXT NOT NULL,
      subject_id TEXT NOT NULL,
      level TEXT NOT NULL,
      summary TEXT NOT NULL,
      analogy TEXT NOT NULL,
      steps_json TEXT NOT NULL,
      common_mistake TEXT NOT NULL,
      self_check TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      total_questions INTEGER NOT NULL,
      correct_answers INTEGER NOT NULL,
      score_percent INTEGER NOT NULL,
      duration_seconds INTEGER NOT NULL,
      weak_topics_json TEXT NOT NULL,
      questions_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      topic TEXT NOT NULL,
      minutes INTEGER NOT NULL,
      session_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id TEXT NOT NULL,
      title TEXT NOT NULL,
      reason TEXT NOT NULL,
      action_type TEXT NOT NULL,
      priority TEXT NOT NULL,
      topic TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      dismissed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

function daysAgoDate(days: number): string {
  return daysAgoIso(days).slice(0, 10);
}

function seedIfEmpty(db: Database): void {
  const existing = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM subjects');
  if (existing && existing.count > 0) return;

  const now = new Date().toISOString();

  db.run(
    `INSERT OR IGNORE INTO student_profile (id, name, program, grade_level, daily_goal_minutes, focus_subjects, updated_at)
     VALUES (1, ?, ?, ?, ?, ?, ?)`,
    [
      'Aarav Sharma',
      'Lenovo LEAP Capstone Track',
      'Undergraduate — Year 2',
      60,
      JSON.stringify(['cs', 'data-ai', 'math']),
      now,
    ]
  );

  const subjects = [
    {
      id: 'cs',
      name: 'Computer Science',
      code: 'CS 101',
      description: 'Core algorithms, data structures, operating systems, and clean software design.',
      difficulty: 'Intermediate',
      cover_key: 'cs_image',
      estimated_hours: 18,
      sort_order: 1,
    },
    {
      id: 'data-ai',
      name: 'Data Science & AI',
      code: 'AI 201',
      description: 'Machine learning fundamentals, neural networks, evaluation metrics, and Python workflows.',
      difficulty: 'Intermediate',
      cover_key: 'ai_svg',
      estimated_hours: 20,
      sort_order: 2,
    },
    {
      id: 'math',
      name: 'Mathematics',
      code: 'MATH 104',
      description: 'Calculus, linear algebra, probability distributions, and discrete reasoning.',
      difficulty: 'Foundational',
      cover_key: 'math_svg',
      estimated_hours: 16,
      sort_order: 3,
    },
    {
      id: 'physics',
      name: 'Physics',
      code: 'PHY 110',
      description: 'Classical mechanics, optics, waves, thermodynamics, and electromagnetism.',
      difficulty: 'Intermediate',
      cover_key: 'science_image',
      estimated_hours: 15,
      sort_order: 4,
    },
    {
      id: 'biology',
      name: 'Biology',
      code: 'BIO 102',
      description: 'Cellular respiration, genetics, molecular biology, and physiological systems.',
      difficulty: 'Foundational',
      cover_key: 'bio_svg',
      estimated_hours: 14,
      sort_order: 5,
    },
    {
      id: 'comm',
      name: 'English & Communication',
      code: 'ENG 105',
      description: 'Technical writing, structured argumentation, presentation clarity, and research synthesis.',
      difficulty: 'Foundational',
      cover_key: 'comm_svg',
      estimated_hours: 12,
      sort_order: 6,
    },
  ];

  for (const s of subjects) {
    db.run(
      `INSERT INTO subjects (id, name, code, description, difficulty, cover_key, estimated_hours, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.name, s.code, s.description, s.difficulty, s.cover_key, s.estimated_hours, s.sort_order]
    );
  }

  const modules: Array<[string, string, string, string, string, number, number, string | null, number]> = [
    ['cs-1', 'cs', 'Arrays, Linked Lists & Stacks', 'Memory layout tradeoffs, insertion costs, and pointer mechanics.', 'Contiguous memory · Big-O · LIFO', 35, 1, daysAgoIso(6), 1],
    ['cs-2', 'cs', 'Recursion & Divide-and-Conquer', 'Base cases, call stack frames, merge sort, and binary search.', 'Base case · Stack frame · Recurrence', 45, 1, daysAgoIso(4), 2],
    ['cs-3', 'cs', 'Trees, Graphs & Shortest Paths', 'BFS, DFS, binary search trees, and Dijkstra intuition.', 'Adjacency list · Traversal · Priority queue', 55, 0, null, 3],
    ['cs-4', 'cs', 'Time & Space Complexity Analysis', 'Comparing algorithmic growth rates and spotting bottlenecks.', 'Asymptotic bounds · Amortized cost', 40, 0, null, 4],

    ['ai-1', 'data-ai', 'Supervised vs. Unsupervised Learning', 'Labeled training sets, regression, classification, and clustering.', 'Features · Labels · K-Means', 35, 1, daysAgoIso(5), 1],
    ['ai-2', 'data-ai', 'Bias, Variance & Overfitting', 'Diagnosing underfitting vs. overfitting with validation curves.', 'Generalization · Regularization · Cross-validation', 45, 0, null, 2],
    ['ai-3', 'data-ai', 'Gradient Descent & Loss Functions', 'How models iteratively minimize error using partial derivatives.', 'Learning rate · Convexity · Backpropagation', 50, 0, null, 3],
    ['ai-4', 'data-ai', 'Evaluation Metrics & Ethics', 'Precision, recall, F1 score, fairness checks, and data quality.', 'Confusion matrix · ROC · Bias audit', 40, 0, null, 4],

    ['math-1', 'math', 'Derivatives & Rates of Change', 'Geometric slope meaning, chain rule, and optimization points.', 'Tangent line · Chain rule · Extrema', 40, 1, daysAgoIso(3), 1],
    ['math-2', 'math', 'Matrices & Linear Transformations', 'Vectors, dot products, matrix multiplication, and eigenvalues.', 'Span · Basis · Determinant', 50, 0, null, 2],
    ['math-3', 'math', 'Conditional Probability & Bayes Rule', 'Updating belief strength when new evidence arrives.', 'Prior · Likelihood · Posterior', 45, 0, null, 3],
    ['math-4', 'math', 'Discrete Logic & Proof Techniques', 'Direct proof, contrapositive, and mathematical induction.', 'Predicates · Base case · Inductive step', 35, 0, null, 4],

    ['phy-1', 'physics', 'Newtonian Laws & Free-Body Diagrams', 'Resolving forces, friction, inertia, and net acceleration.', 'Force vectors · Equilibrium · Momentum', 40, 1, daysAgoIso(2), 1],
    ['phy-2', 'physics', 'Optics, Refraction & Snell’s Law', 'How light bends across refractive indices and disperses through prisms.', 'Index of refraction · Dispersion · Lenses', 45, 0, null, 2],
    ['phy-3', 'physics', 'Work, Energy & Conservation', 'Kinetic/potential transformations and power calculations.', 'Work-energy theorem · Closed systems', 35, 0, null, 3],

    ['bio-1', 'biology', 'Cell Structure & Membrane Transport', 'Diffusion, osmosis, active transport, and organelle roles.', 'Osmotic gradient · ATP · Lipid bilayer', 35, 1, daysAgoIso(5), 1],
    ['bio-2', 'biology', 'Cellular Respiration & ATP Synthesis', 'Glycolysis, Krebs cycle, and the electron transport chain.', 'Oxidation · Mitochondria · Proton gradient', 45, 0, null, 2],
    ['bio-3', 'biology', 'DNA Replication & Gene Expression', 'Transcription, translation, and mRNA codon decoding.', 'Polymerase · Ribosome · Mutations', 40, 0, null, 3],

    ['comm-1', 'comm', 'Structuring Technical Documentation', 'Writing executive summaries, problem statements, and clear READMEs.', 'Audience · Hierarchy · Conciseness', 30, 1, daysAgoIso(4), 1],
    ['comm-2', 'comm', 'Presenting Capstone Projects', 'Translating technical impact into concise visual storytelling.', 'Problem-Solution-Impact · Visual pacing', 30, 0, null, 2],
    ['comm-3', 'comm', 'Academic Citation & Research Synthesis', 'Summarizing sources accurately without losing nuance.', 'Evidence mapping · Paraphrasing', 25, 0, null, 3],
  ];

  for (const m of modules) {
    db.run(
      `INSERT INTO subject_modules (id, subject_id, title, summary, key_concepts, duration_minutes, completed, completed_at, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      m
    );
  }

  // Initial chat conversation welcoming the student
  db.run(
    `INSERT INTO chat_messages (session_id, role, content, subject_id, style, bookmarked, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      'default',
      'assistant',
      'Welcome to **LEAP Scholar**. Ask any concept question, paste a tricky problem step, or request an exam-ready summary.\n\nChoose a subject and explanation style above whenever you want responses tailored to your exact coursework.',
      'cs',
      'Clear & Step-by-Step',
      0,
      daysAgoIso(1),
    ]
  );

  // Seed study sessions over the past 7 days so analytics charts render real SQLite data
  const seededSessions: Array<[string, string, string, number, string]> = [
    ['cs', 'Module', 'Arrays, Linked Lists & Stacks', 40, daysAgoDate(6)],
    ['data-ai', 'Module', 'Supervised vs. Unsupervised Learning', 35, daysAgoDate(5)],
    ['biology', 'Reading', 'Cell Structure & Membrane Transport', 25, daysAgoDate(5)],
    ['cs', 'Quiz', 'Recursion & Binary Search', 30, daysAgoDate(4)],
    ['comm', 'Module', 'Technical Documentation Structure', 35, daysAgoDate(4)],
    ['math', 'Explainer', 'Derivatives & Chain Rule', 50, daysAgoDate(3)],
    ['physics', 'Module', 'Free-Body Diagrams', 45, daysAgoDate(2)],
    ['data-ai', 'Quiz', 'Bias-Variance Tradeoff', 30, daysAgoDate(2)],
    ['math', 'Practice', 'Conditional Probability Warmup', 40, daysAgoDate(1)],
    ['cs', 'AI Tutor', 'Dijkstra vs. BFS intuition', 25, daysAgoDate(0)],
  ];

  for (const s of seededSessions) {
    db.run(
      `INSERT INTO study_sessions (subject_id, activity_type, topic, minutes, session_date, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [s[0], s[1], s[2], s[3], s[4], new Date().toISOString()]
    );
  }

  // Seed realistic initial quiz attempts
  const seededQuizzes: Array<[string, string, string, number, number, number, number, string[], unknown[], string]> = [
    ['cs', 'Recursion & Divide-and-Conquer', 'Medium', 5, 4, 80, 215, ['Recurrence Relations'], [], daysAgoIso(4)],
    ['data-ai', 'Bias, Variance & Overfitting', 'Medium', 5, 3, 60, 240, ['Regularization', 'Validation Curves'], [], daysAgoIso(2)],
    ['math', 'Derivatives & Chain Rule', 'Easy', 5, 5, 100, 180, [], [], daysAgoIso(1)],
  ];

  for (const q of seededQuizzes) {
    db.run(
      `INSERT INTO quiz_attempts (subject_id, topic, difficulty, total_questions, correct_answers, score_percent, duration_seconds, weak_topics_json, questions_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [q[0], q[1], q[2], q[3], q[4], q[5], q[6], JSON.stringify(q[7]), JSON.stringify(q[8]), q[9]]
    );
  }

  // Seed initial personalized recommendations
  const seededRecs: Array<[string, string, string, string, string, string, number]> = [
    ['data-ai', 'Review Regularization & Validation Curves', 'Your recent Bias-Variance quiz scored 60% — a targeted explainer will close this gap.', 'explainer', 'High', 'Regularization (L1 vs L2) and overfitting', 15],
    ['cs', 'Practice Shortest Path Graph Algorithms', 'Next unlocked module in Computer Science 101 after completing recursion.', 'quiz', 'Medium', 'BFS, DFS, and Dijkstra shortest paths', 20],
    ['math', 'Update intuition on Bayes’ Rule', 'Core prerequisite before diving into probabilistic AI classifiers.', 'tutor', 'Medium', 'Bayes Theorem with a medical testing example', 15],
    ['physics', 'Explore Prism Dispersion & Snell’s Law', 'Short visual concept session builds intuition for optics problems.', 'explainer', 'Low', 'Snell Law and refraction through a glass prism', 12],
  ];

  for (const r of seededRecs) {
    db.run(
      `INSERT INTO recommendations (subject_id, title, reason, action_type, priority, topic, estimated_minutes, dismissed, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [r[0], r[1], r[2], r[3], r[4], r[5], r[6], now]
    );
  }

  persistDb();
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await initSqlJs();
      ensureDataDir();
      let db: Database;
      if (fs.existsSync(DB_FILE)) {
        const buffer = fs.readFileSync(DB_FILE);
        db = new SQL.Database(buffer);
      } else {
        db = new SQL.Database();
      }
      db.run('PRAGMA foreign_keys = ON;');
      initSchema(db);
      dbInstance = db;
      seedIfEmpty(db);
      return db;
    })();
  }
  return dbPromise;
}

export { queryAll, queryOne };
