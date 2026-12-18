# SprintDesk – Smart Issue Tracking & Project Management Platform

SprintDesk is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) project management, Kanban workflow, and bug tracking platform built for software engineering teams.

---

## 1. Project Overview

Software development teams need a single source of truth to coordinate project milestones, assign sprint tasks, track defect resolution, and discuss technical blockers. SprintDesk replaces fragmented spreadsheets and chat threads with role-based project workspaces, live MongoDB analytics, an interactive Kanban board, and a structured bug tracker.

## 2. Problem Statement

Small-to-midsize engineering teams often struggle with:
- Lack of visibility into overdue tasks, critical bugs, and project completion percentages.
- Unclear task ownership between project managers (Admins) and software developers.
- Scattered bug reproduction steps and status updates without centralized comment threads.

## 3. Objectives

- Deliver a secure, role-based (Admin & Developer) SaaS workspace backed by MongoDB and Mongoose.
- Provide real-time dashboard analytics computed directly from database aggregations.
- Enable complete CRUD workflows for projects, tasks, bug reports, team members, and chronological comments.
- Enforce strict security practices: bcrypt password hashing, JWT authentication, input validation, and ownership/role authorization.

## 4. Key Features

- **Authentication & Role-Based Access Control (RBAC)**: Register, login, logout, profile updates, password changes, JWT authentication (`Authorization: Bearer` + `HttpOnly` cookie), and `Admin` / `Developer` permissions.
- **Engineering Dashboard**: Live MongoDB metrics (total projects, total/completed/pending/in-progress/overdue/high-priority tasks, team count, completion percentage) and interactive charts (Tasks by Status, Tasks by Priority, Project Progress).
- **Project Management**: Full CRUD for projects, key prefixes (e.g., `CGW`), start/deadline dates, status tracking, and team membership assignment.
- **Task Management**: Create, edit, delete, assign, search, filter (status, priority, assignee, overdue), sort by due date, and discuss via comments.
- **Kanban Board**: Four-column board (`To Do`, `In Progress`, `In Review`, `Completed`) with drag-and-drop and accessible status selectors.
- **Bug Tracker**: Report bugs with severity (`Low`, `Medium`, `High`, `Critical`), reproduction steps, developer assignment, resolution timestamps, and comments.
- **Team Directory**: View workload statistics per engineer, add team members, and manage roles (Admin).

## 5. Technologies Used

- **Frontend**: React 19, Vite, React Router DOM, Axios, Tailwind CSS, Lucide React
- **Backend**: Node.js, Express.js, JavaScript (ESM)
- **Database**: MongoDB Atlas / Mongoose ODM (with automatic `mongodb-memory-server` fallback for zero-config local preview)
- **Security**: JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, strict input validation, CORS origin allowlisting

## 6. MERN Architecture Diagram

```
+-----------------------------+        HTTPS / REST JSON        +------------------------------+
|   React + Vite Frontend     |  <--------------------------->  |   Express.js REST API        |
|  (Router, Axios, Context)   |   Authorization: Bearer / Cookie|  (Routes, Middleware, MVC)     |
+-----------------------------+                                 +--------------+---------------+
                                                                               |
                                                                      Mongoose ODM Queries
                                                                               |
                                                                               v
                                                                +------------------------------+
                                                                |   MongoDB Atlas / MongoDB    |
                                                                | Users, Projects, Tasks,      |
                                                                | Bugs, Comments               |
                                                                +------------------------------+
```

## 7. Folder Structure

```text
├── server/
│   ├── config/          # Database connection & environment config
│   ├── controllers/     # Business logic for Auth, Users, Projects, Tasks, Bugs, Comments, Dashboard
│   ├── middleware/      # JWT protect, RBAC authorize, ObjectId validation, centralized error handler
│   ├── models/          # Mongoose schemas (User, Project, Task, Bug, Comment)
│   ├── routes/          # Modular Express routers
│   ├── utils/           # AppError, asyncHandler, JWT & cookie utilities
│   ├── validators/      # Strict input & NoSQL injection validators
│   ├── app.js           # Express app configuration & /api route mounting
│   ├── server.js        # Standalone Express server entry point (Render deployment)
│   └── package.json     # Standalone server manifest
├── src/
│   ├── components/      # Reusable UI components (Modal, CommentSection, Avatar, StatusText, EmptyState)
│   ├── context/         # AuthContext & ToastContext
│   ├── hooks/           # useToast hook
│   ├── layouts/         # Responsive sidebar + breadcrumb AppLayout
│   ├── pages/           # 11 application pages (Login, Register, Dashboard, Projects, Tasks, Kanban, Bugs, Team, Profile, 404)
│   ├── services/        # Axios API client with Bearer token support
│   ├── utils/           # Date & status formatters
│   ├── App.jsx          # React Router route map
│   └── main.tsx         # Vite client entry point
├── docs/                # API, Database, Testing & Code0, Deployment, and Interview documentation
├── server.ts            # Unified full-stack dev/prod server mounting Express API + Vite on port 3000
├── .env.example         # Safe environment variable template
└── package.json         # Root workspace dependencies & scripts
```

## 8. Database Schema Overview

Five Mongoose collections using `ObjectId` references and query indexes:
1. **Users** (`name`, `email`, `password` hashed, `role`, `jobTitle`, `avatarColor`)
2. **Projects** (`name`, `key`, `description`, `startDate`, `deadline`, `status`, `owner` -> `User`, `members` -> `[User]`)
3. **Tasks** (`issueKey`, `title`, `description`, `project` -> `Project`, `assignee` -> `User`, `reporter` -> `User`, `priority`, `status`, `dueDate`)
4. **Bugs** (`issueKey`, `title`, `description`, `stepsToReproduce`, `project` -> `Project`, `assignee` -> `User`, `reporter` -> `User`, `severity`, `status`, `resolvedAt`)
5. **Comments** (`text`, `author` -> `User`, `targetType`, `task` -> `Task`, `bug` -> `Bug`)

See [`docs/DATABASE_SCHEMA.md`](./docs/DATABASE_SCHEMA.md) for full field definitions and indexes.

## 9. API Endpoint Documentation

See [`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md) for the complete REST API specification.

## 10. Installation & Environment Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/<your-username>/sprintdesk-mern-project-management.git
   cd sprintdesk-mern-project-management
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Set `MONGODB_URI` to your MongoDB Atlas connection string (or leave blank in local development to use the built-in in-memory MongoDB server) and set a strong `JWT_SECRET`.

## 11. Running Frontend & Backend

- **Unified Full-Stack Development Server (Recommended)**:
  ```bash
  npm run dev
  ```
  Runs Express API + Vite frontend together on `http://localhost:3000`.
- **Standalone Backend Server**:
  ```bash
  node server/server.js
  ```
- **Production Build & Start**:
  ```bash
  npm run build
  npm start
  ```

## 12. Screenshots

Add captured UI screenshots of Dashboard, Projects, Kanban Board, Tasks, and Bug Tracker into a `screenshots/` folder before final GitHub submission.

## 13. Testing Details

See [`docs/TESTING_AND_CODE0.md`](./docs/TESTING_AND_CODE0.md) for executed backend API verification logs, Postman test checklist, and Code0 documentation templates.

## 14. Code0 AI Development Experience

Structured templates for documenting 3–5 real Code0 VS Code extension activities are provided in [`docs/TESTING_AND_CODE0.md`](./docs/TESTING_AND_CODE0.md).

## 15. Deployment & Interview Preparation

- Deployment guide (Vercel + Render + MongoDB Atlas): [`docs/DEPLOYMENT_GUIDE.md`](./docs/DEPLOYMENT_GUIDE.md)
- Beginner-friendly architecture walkthrough, 20 project Q&As, and 2-minute interview pitch: [`docs/INTERVIEW_GUIDE.md`](./docs/INTERVIEW_GUIDE.md)

## 16. Built-In Demo Workspace & GitHub Submission

- **Demo Accounts**: On a fresh database, open `/login` and use the **Built-In Demo Accounts** launcher (`admin@sprintdesk.io`, `aarav.dev@sprintdesk.io`, `maya.dev@sprintdesk.io`, `karthik.qa@sprintdesk.io`) with your chosen presentation password (or configure `DEMO_PASSWORD` in `.env` to auto-seed at boot).
- **Push to GitHub** (`sprintdesk-mern-project-management`):
  ```bash
  git add .
  git commit -m "feat: complete SprintDesk MERN project management platform"
  git remote add origin https://github.com/<your-username>/sprintdesk-mern-project-management.git
  git push -u origin main
  ```

## 17. Known Limitations & Future Improvements

- **Limitations**: If `MONGODB_URI` is left blank, data is stored in an ephemeral in-memory MongoDB instance that resets on server restart; configure MongoDB Atlas for persistent storage. Real-time WebSocket push notifications are not yet enabled (manual refresh or action updates state).
- **Future Improvements**: Email invitations via SMTP, WebSocket live Kanban updates, sprint burndown history snapshots, and GitHub PR link integration.
