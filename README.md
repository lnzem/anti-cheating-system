# ExamGuard - Online Anti-Cheating Examination System

A full-stack, secure online examination platform engineered with Next.js App Router, Prisma ORM, Tailwind CSS, and comprehensive proctoring capabilities to eliminate cheating and monitor candidate behavior in real-time.

---

## 🚀 Key Features

### 🛡️ Real-Time Proctoring & Anti-Cheat Suite
- **Tab & Window Focus Detection**: Immediately logs violations when students switch tabs (`visibilitychange`) or lose window focus (`blur`).
- **Clipboard Lock**: Prevents copying questions, cutting text, and pasting unauthorized answers.
- **Context Menu & Shortcut Blocking**: Disables right-click and blocks shortcuts such as `Ctrl+C`, `Ctrl+V`, `Ctrl+P`, `F12`, `Alt+Tab`, and Developer Console shortcuts (`Ctrl+Shift+I`).
- **Print Screen Detection**: Detects and logs screen snapshot attempts.
- **Fullscreen Enforcement**: Requests and monitors fullscreen mode with auto-flagging on exit.
- **Automated Risk Assessment**: Exam sessions reaching 5 or more violations are automatically flagged as suspicious (`FLAGGED`).
- **Watermark Security Overlay**: Overlays student identity details across the viewport to deter mobile photography.

### 📊 Real-Time Admin & Proctor Dashboard
- **Live Monitoring Feed**: Auto-refreshes every 5 seconds with active sessions, elapsed timers, and live violation tallies.
- **Violation Breakdown**: Granular categorization and visual metrics by violation type.
- **Session Investigation & Audit**: View comprehensive violation timelines with exact timestamps, inspect candidate answers vs. answer keys, and export reports (`.txt`).
- **Exam Management**: Intuitive dynamic exam creator supporting variable durations, question points, and multiple-choice options.
- **Proctoring Sensitivity Settings**: Configure threshold triggers, toggle detection modules, and adjust exam policies.

---

## 🛠️ Tech Stack
- **Framework**: Next.js 15+ (App Router, Server Actions / Route Handlers)
- **Database / ORM**: SQLite / PostgreSQL with Prisma ORM
- **Authentication**: JWT token storage via Secure HTTP-Only Cookies
- **Styling**: Tailwind CSS (Dark Modern Theme)
- **Deployment**: Vercel Ready

---

## ⚡ Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file in the root:
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="examguard-super-secret-jwt-key"
```

### 3. Initialize Database & Seed Demo Data
```bash
npx prisma db push
npx tsx prisma/seed.ts
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Default Credentials

| Role | Email | Password |
|---|---|---|
| **Admin / Proctor** | `admin@exam.com` | `admin123` |
| **Student** | `student@exam.com` | `student123` |

---

## ☁️ Deploying to Vercel

1. Push this repository to GitHub: `https://github.com/lnzem/anti-cheating-system`
2. Import the project in [Vercel](https://vercel.com).
3. Set your Environment Variables in Vercel:
   - `JWT_SECRET`: Random secure string
   - `DATABASE_URL`: Hosted Postgres / Prisma Accelerate / Turso connection string (for production persistence)
4. Deploy!
