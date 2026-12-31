# LEAP Scholar — AI Personalized Learning Assistant

**Lenovo LEAP Internship Capstone Assignment**  
**UN Sustainable Development Goal:** Goal 4 — Quality Education

LEAP Scholar is a full-stack AI learning assistant built to help students overcome limited access to individualized tutoring, plain-language concept explanations, adaptive practice quizzes, and structured progress tracking.

---

## Core Features

1. **Overview & Student Dashboard** — Personalized welcome hero, 4-metric KPI strip, active study streak, subject mastery snapshot, and editable student profile.
2. **AI Study Tutor Chatbot** — Multi-turn educational chat powered by server-side Gemini (`@google/genai`), with subject context, explanation style selector, Markdown/code rendering, reply bookmarking, copy button, and retry handling.
3. **Personalized Learning Recommendations** — Actionable next steps derived from recent quiz weak topics and incomplete modules, with one-click AI plan refresh.
4. **Concept Explainer** — Turns difficult topics into plain-language summaries, everyday analogies, step-by-step mental models, common mistakes, and self-checks, saved to SQLite for exam revision.
5. **Quiz Studio** — Generates Easy/Medium/Hard multiple-choice quizzes (3, 5, or 8 items) with instant answer rationales and automatic weak-topic detection.
6. **Subject-Wise Learning Tracks** — 6 core disciplines (`CS 101`, `AI 201`, `MATH 104`, `PHY 110`, `BIO 102`, `ENG 105`) with persistent module checklists and direct launch actions.
7. **Progress Tracking Dashboard** — Weekly study-time bar chart, quiz score trend line chart, manual study session logger, searchable quiz ledger, and CSV export.
8. **Error Handling & Resilient Fallbacks** — Input validation, server retry backoff, clear error banners with retry controls, and offline study guidance when upstream AI calls fail.
9. **Printable PDF Capstone Documentation** — Built-in A4 print-to-PDF documentation view (`Capstone Docs`) covering SDG 4 selection, problem statement, objectives, architecture, setup, and future scope, plus one-click Markdown download.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons, React Markdown
- **Backend:** Node.js + Express (`server.ts`)
- **AI Engine:** `@google/genai` SDK (`gemini-helium`) via server-side `/api/*` endpoints
- **Database:** SQLite (`sql.js`) persisted atomically to `data/leap_learning.sqlite`

---

## Project Structure

```text
├── server.ts                 # Express API server & Vite integration
├── server/
│   ├── db.ts                 # SQLite schema, seed data & atomic disk persistence
│   └── gemini.ts             # Server-side @google/genai client & retry helper
├── data/
│   └── leap_learning.sqlite  # Auto-created SQLite database file
├── src/
│   ├── App.tsx               # Navigation shell, top bar, dark mode & mobile drawer
│   ├── index.css             # Tailwind v4 tokens, typography & @media print rules
│   ├── lib/api.ts            # Typed frontend API wrapper
│   ├── types/learning.ts     # Shared TypeScript interfaces
│   └── components/
│       ├── OverviewView.tsx
│       ├── TutorView.tsx
│       ├── ExplainerView.tsx
│       ├── QuizView.tsx
│       ├── SubjectsView.tsx
│       ├── ProgressView.tsx
│       ├── CapstoneDocsView.tsx
│       ├── SubjectArtwork.tsx
│       └── ErrorBanner.tsx
├── .env.example
└── package.json
```

---

## Setup & Installation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY inside .env (or configure via AI Studio Secrets)

# 3. Start the full-stack app (Express + Vite on port 3000)
npm run dev

# 4. Open in browser
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Database and AI configuration status |
| `GET` | `/api/dashboard` | Loads profile, subjects, modules, quizzes, sessions, recommendations, saved explanations, and chat history |
| `PUT` | `/api/profile` | Updates student profile and daily study goal |
| `PATCH` | `/api/modules/:id/toggle` | Marks a syllabus module complete or incomplete |
| `POST` | `/api/chat` | Sends a multi-turn message to the AI Study Tutor |
| `PATCH` | `/api/chat/:id/bookmark` | Bookmarks or unbookmarks an assistant reply |
| `DELETE` | `/api/chat` | Starts a fresh tutor conversation |
| `POST` | `/api/explain` | Generates and persists a structured Concept Explanation |
| `DELETE` | `/api/explanations/:id` | Deletes a saved explanation |
| `POST` | `/api/quiz/generate` | Generates structured MCQ questions via Gemini |
| `POST` | `/api/quiz/attempts` | Saves completed quiz results and flags weak topics |
| `POST` | `/api/recommendations/refresh` | Refreshes personalized study recommendations |
| `DELETE` | `/api/recommendations/:id` | Dismisses a recommendation |
| `POST` | `/api/sessions` | Logs a manual study session |

## Exporting the PDF Capstone Report

1. Launch the app and navigate to **Capstone Docs** in the sidebar.
2. Enter your GitHub repository link in the top field.
3. Click **Print / Save as PDF** and select **Save as PDF** in the browser print dialog (sidebar and controls hide automatically for a clean A4 layout).

## Testing Checklist

- Toggle a module in **Subjects** and verify the **Overview** completion counter updates and persists after page refresh.
- Ask a question in **AI Tutor**, bookmark the reply, filter by **Saved replies**, and refresh.
- Generate a breakdown in **Concept Explainer** and confirm it appears in the **Saved library**.
- Complete a 3-question quiz in **Quiz Studio** and verify the attempt appears in **Progress** charts and ledger.
- Export the CSV from **Progress** and download the Markdown report from **Capstone Docs**.
