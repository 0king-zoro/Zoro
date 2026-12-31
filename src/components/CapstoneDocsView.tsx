import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { SDG_BANNER_URL } from './SubjectArtwork';
import type { DashboardData } from '../types/learning';

interface CapstoneDocsViewProps {
  data: DashboardData;
  showToast: (message: string) => void;
}

export function CapstoneDocsView({ data, showToast }: CapstoneDocsViewProps) {
  const [repoUrl, setRepoUrl] = useState('https://github.com/your-username/leap-scholar-ai-learning-assistant');
  const [bannerFailed, setBannerFailed] = useState(false);

  const completedModules = data.subjects.flatMap((s) => s.modules).filter((m) => m.completed).length;
  const totalModules = data.subjects.flatMap((s) => s.modules).length;
  const avgQuizScore = data.quizzes.length
    ? Math.round(data.quizzes.reduce((acc, q) => acc + q.scorePercent, 0) / data.quizzes.length)
    : 0;

  const handleDownloadMarkdown = () => {
    const markdown = `# LEAP Scholar — AI Personalized Learning Assistant

**Program:** Lenovo LEAP Internship Capstone Assignment  
**Student:** ${data.profile.name} (${data.profile.gradeLevel})  
**UN Sustainable Development Goal:** Goal 4 — Quality Education  
**GitHub Repository:** ${repoUrl}

---

## 1. Selected SDG & Reason for Selection
**SDG Goal 4 — Quality Education** aims to ensure inclusive and equitable quality education and promote lifelong learning opportunities for all. This goal was chosen because millions of students still lack timely individual guidance, structured revision plans, and accessible doubt-solving support outside classroom hours.

## 2. Problem Statement
Many students have limited access to personalized learning resources, proper guidance, and instant doubt-solving support. Traditional classroom instruction cannot always provide individual attention to every learner, creating difficulties in understanding foundational concepts, completing assignments, and preparing confidently for examinations.

## 3. Project Objective
Develop an AI-powered personalized learning assistant that answers student questions in real time, simplifies difficult concepts, recommends tailored study paths, generates interactive practice quizzes, and tracks measurable progress inside a persistent database.

## 4. Proposed Solution
**LEAP Scholar** unifies five connected study workflows inside one Lenovo-inspired workspace:
- Multi-turn **AI Study Tutor** tailored by subject and explanation style
- **Concept Explainer** producing structured summaries, analogies, mental models, common mistakes, and self-checks
- **Quiz Studio** generating interactive multiple-choice assessments with instant rationales and weak-topic feedback
- **Subject Hubs** organizing 6 core disciplines with persistent SQLite module checklists
- **Progress Dashboard** turning completed modules, quiz attempts, and logged sessions into clear analytics

## 5. Technology Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons, React Markdown
- **Backend:** Node.js + Express (\`server.ts\`) with Vite middleware in development
- **AI Integration:** Server-side \`@google/genai\` SDK (\`gemini-helium\`) via structured \`ai.interactions.create\` endpoints
- **Database:** Real SQLite database (\`sql.js\`) persisted to \`data/leap_learning.sqlite\`

## 6. Setup & Installation
\`\`\`bash
npm install
# Configure GEMINI_API_KEY in .env (or AI Studio Secrets)
npm run dev
# Open http://localhost:3000
\`\`\`

## 7. Future Scope
- Multilingual doubt-solving and regional language explanations
- Voice-based tutoring and audio lecture summarization
- Collaborative study rooms and educator assignment dashboards
- Spaced-repetition flashcard decks generated from missed quiz items
- Offline Progressive Web App caching for low-connectivity regions
`;
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'LEAP_Scholar_Capstone_Documentation.md';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded Markdown documentation.');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Controls Bar (hidden when printing to PDF) */}
      <div className="no-print rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <label className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
          <span className="font-medium text-ink-500 dark:text-slate-400 whitespace-nowrap">
            GitHub repo link:
          </span>
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            className="flex-1 px-3 py-1.5 rounded-md border border-surface-border dark:border-slate-700 bg-surface-canvas dark:bg-[#0d1016] text-xs font-mono text-ink-950 dark:text-slate-100"
          />
        </label>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-surface-border dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download MD
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#e1251b] hover:bg-[#c51d14] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Printable Capstone Document */}
      <article className="print-doc-container rounded-xl border border-surface-border dark:border-slate-800 bg-white dark:bg-[#131720] p-6 sm:p-10 space-y-8 text-ink-950 dark:text-slate-100">
        {/* Document Header */}
        <header className="space-y-4 pb-6 border-b border-surface-border dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded-[3px] bg-[#e1251b] text-white font-display font-bold text-[11px] flex items-center justify-center">
              L
            </span>
            <p className="text-xs font-medium text-ink-500 dark:text-slate-400">
              Lenovo LEAP Internship Capstone Assignment <span aria-hidden="true">·</span> Submission Documentation
            </p>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ink-950 dark:text-white">
            LEAP Scholar: AI Personalized Learning Assistant
          </h1>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
            <div>
              <dt className="text-ink-500 dark:text-slate-400">Author / Student</dt>
              <dd className="font-medium mt-0.5">{data.profile.name} · {data.profile.gradeLevel}</dd>
            </div>
            <div>
              <dt className="text-ink-500 dark:text-slate-400">Selected SDG</dt>
              <dd className="font-medium mt-0.5">Goal 4 — Quality Education</dd>
            </div>
            <div>
              <dt className="text-ink-500 dark:text-slate-400">Repository</dt>
              <dd className="font-mono text-[11px] mt-0.5 break-all">{repoUrl}</dd>
            </div>
          </dl>
        </header>

        {/* Visual Banner */}
        <div className="print-break-inside-avoid rounded-lg overflow-hidden border border-surface-border dark:border-slate-800 h-52 sm:h-64 bg-slate-100 dark:bg-slate-800">
          {!bannerFailed ? (
            <img
              src={SDG_BANNER_URL}
              alt="Students studying collaboratively with laptops and notebooks in a bright library atrium"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm text-ink-500">
              UN SDG 4 — Quality Education
            </div>
          )}
        </div>

        {/* 01. SDG Selection */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">
            01. Selected SDG &amp; Reason for Selection
          </h2>
          <p className="text-sm leading-relaxed text-ink-700 dark:text-slate-300">
            This project aligns with <strong>UN Sustainable Development Goal 4 — Quality Education</strong>, which seeks to ensure inclusive and equitable quality education and promote lifelong learning opportunities for all. It was selected because access to timely, individualized academic guidance remains uneven: students studying independently often hit conceptual bottlenecks with no tutor available, leading to disengagement and lower exam readiness.
          </p>
        </section>

        {/* 02. Problem Statement */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">02. Problem Statement</h2>
          <p className="text-sm leading-relaxed text-ink-700 dark:text-slate-300">
            Many students have limited access to personalized learning resources, structured guidance, and instant doubt-solving support. Traditional one-size-fits-all instruction cannot always adapt pacing or explanation style to each student’s needs, making it harder to master foundational concepts, finish assignments accurately, and prepare for exams effectively.
          </p>
        </section>

        {/* 03. Project Objective */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">03. Project Objective</h2>
          <p className="text-sm leading-relaxed text-ink-700 dark:text-slate-300">
            Design and deliver a practical, beginner-friendly AI learning assistant that provides personalized educational support, answers questions clearly, explains complex concepts in plain language, generates adaptive practice quizzes, recommends focused next steps, and tracks measurable learning progress across sessions.
          </p>
        </section>

        {/* 04. Proposed Solution */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">04. Proposed Solution</h2>
          <p className="text-sm leading-relaxed text-ink-700 dark:text-slate-300">
            <strong>LEAP Scholar</strong> replaces fragmented study tools with a single calm, responsive web application backed by a real SQLite database and server-side generative AI endpoints. Every quiz attempt and completed module updates the student’s progress ledger and automatically informs personalized study recommendations—closing the loop between asking doubts, practicing recall, and measuring improvement.
          </p>
        </section>

        {/* 05. Features */}
        <section className="print-break-inside-avoid space-y-3">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">05. Project Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-ink-700 dark:text-slate-300">
            <div><strong>Homepage &amp; Dashboard:</strong> KPI strip, active streak, subject mastery snapshot, and editable student profile.</div>
            <div><strong>AI Study Tutor:</strong> Multi-turn educational chatbot with subject context, style selector, Markdown/code rendering, and reply bookmarking.</div>
            <div><strong>Personalized Recommendations:</strong> AI-refreshed study queue prioritized from weak quiz topics and incomplete modules.</div>
            <div><strong>Concept Explainer:</strong> Structured summaries, everyday analogies, step-by-step mental models, common mistakes, and self-checks.</div>
            <div><strong>Quiz Studio:</strong> On-demand MCQ generator (Easy/Medium/Hard) with instant explanations and score logging.</div>
            <div><strong>Subject-Wise Tracks:</strong> Six disciplines with persistent SQLite module checklists and one-click tool launches.</div>
            <div><strong>Progress Analytics:</strong> Weekly study-time bar chart, quiz score trend line, manual session logger, and CSV export.</div>
            <div><strong>Error Handling &amp; Fallbacks:</strong> Explicit retry controls, input validation, and transparent offline study tips on API errors.</div>
          </div>
        </section>

        {/* 06. Technology Stack */}
        <section className="print-break-inside-avoid space-y-3">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">06. Technology Stack &amp; Architecture</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-500 dark:text-slate-400 border-b border-surface-border dark:border-slate-800">
                  <th className="py-2 pr-4 font-medium">Layer</th>
                  <th className="py-2 px-4 font-medium">Implementation</th>
                  <th className="py-2 pl-4 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-slate-800 text-xs">
                <tr>
                  <td className="py-2.5 pr-4 font-semibold">Frontend</td>
                  <td className="py-2.5 px-4">React 19, TypeScript, Tailwind CSS v4, Recharts</td>
                  <td className="py-2.5 pl-4 text-ink-500 dark:text-slate-400">Responsive Lenovo-inspired desktop/mobile workspace &amp; charts</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold">Backend API</td>
                  <td className="py-2.5 px-4">Node.js + Express (<code>server.ts</code>)</td>
                  <td className="py-2.5 pl-4 text-ink-500 dark:text-slate-400">Validated REST routes, retry logic, and secure API proxy</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold">AI Integration</td>
                  <td className="py-2.5 px-4"><code>@google/genai</code> (<code>gemini-helium</code>)</td>
                  <td className="py-2.5 pl-4 text-ink-500 dark:text-slate-400">Structured JSON quizzes/explainers &amp; multi-turn tutoring</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold">Database</td>
                  <td className="py-2.5 px-4">SQLite via <code>sql.js</code></td>
                  <td className="py-2.5 pl-4 text-ink-500 dark:text-slate-400">Persistent file at <code>data/leap_learning.sqlite</code> (8 normalized tables)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-ink-500 dark:text-slate-400">
            SQLite tables: <code>student_profile</code>, <code>subjects</code>, <code>subject_modules</code>, <code>chat_messages</code>, <code>saved_explanations</code>, <code>quiz_attempts</code>, <code>study_sessions</code>, <code>recommendations</code>.
          </p>
        </section>

        {/* 07. Folder Structure & Setup */}
        <section className="print-break-inside-avoid space-y-3">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">07. Folder Structure &amp; Setup</h2>
          <pre className="rounded-lg bg-[#111318] text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
{`leap-scholar/
├── server.ts                 # Express API server & Vite integration
├── server/
│   ├── db.ts                 # SQLite (sql.js) schema, seed & file persistence
│   └── gemini.ts             # Server-side @google/genai client & retry helper
├── data/
│   └── leap_learning.sqlite  # Auto-created persistent SQLite database
├── src/
│   ├── App.tsx               # Navigation shell, top bar & theme toggle
│   ├── index.css             # Tailwind tokens, typography & @media print PDF rules
│   ├── lib/api.ts            # Typed frontend API client
│   ├── types/learning.ts     # Shared TypeScript interfaces
│   └── components/           # Overview, Tutor, Explainer, Quiz, Subjects, Progress, Docs
├── README.md                 # GitHub setup and testing guide
└── package.json              # Scripts and dependencies`}
          </pre>
          <p className="text-xs text-ink-700 dark:text-slate-300 font-mono">
            Setup: npm install &nbsp;→&nbsp; set GEMINI_API_KEY in .env &nbsp;→&nbsp; npm run dev &nbsp;→&nbsp; open http://localhost:3000
          </p>
        </section>

        {/* 08. Live Snapshot & Screenshot Checklist */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">08. Live Workspace Snapshot &amp; Screenshots</h2>
          <p className="text-sm text-ink-700 dark:text-slate-300 tabular-nums">
            Current recorded state: <strong>{completedModules}/{totalModules}</strong> modules completed, <strong>{data.quizzes.length}</strong> quiz attempts saved (average <strong>{avgQuizScore}%</strong>), and <strong>{data.explanations.length}</strong> saved concept explanations.
          </p>
          <p className="text-xs text-ink-500 dark:text-slate-400">
            Submission capture checklist: (1) Overview Dashboard, (2) AI Study Tutor conversation, (3) Concept Explainer breakdown, (4) Quiz Studio active question &amp; score screen, (5) Progress Analytics charts, (6) Mobile responsive drawer view.
          </p>
        </section>

        {/* 09. Future Scope */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-lg font-bold text-ink-950 dark:text-white">09. Future Scope</h2>
          <ul className="list-disc ml-5 space-y-1.5 text-sm text-ink-700 dark:text-slate-300">
            <li>Multilingual tutoring support so regional-language learners can ask doubts comfortably.</li>
            <li>Audio input and text-to-speech playback for hands-free revision and accessibility.</li>
            <li>Spaced-repetition flashcards automatically derived from missed quiz questions.</li>
            <li>Educator dashboard with class-wide mastery summaries and custom syllabus uploads.</li>
            <li>Offline-first PWA caching for reliable use in low-bandwidth communities.</li>
          </ul>
        </section>
      </article>
    </div>
  );
}
