# SprintDesk Testing & Code0 Documentation

## Part 1: Verified Automated Backend API Checks

The following HTTP integration checks were executed directly against the Express + Mongoose server (`server/app.js` connected to MongoDB via `server/config/db.js`) during build verification:

| # | Test Case | Endpoint | Expected | Actual Observed Result | Status |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | Health check | `GET /api/health` | `200 OK` | `200` (`databaseMode: memory`) | Passed |
| 2 | First user registration (Admin) | `POST /api/auth/register` | `201`, role `Admin`, no password in JSON | `201`, role `Admin`, `password` omitted | Passed |
| 3 | Duplicate email registration | `POST /api/auth/register` | `409 Conflict` | `409` (`An account with this email address already exists`) | Passed |
| 4 | Incorrect password login | `POST /api/auth/login` | `401 Unauthorized` | `401` | Passed |
| 5 | Missing authentication token | `GET /api/projects` | `401 Unauthorized` | `401` | Passed |
| 6 | Invalid JWT token | `GET /api/projects` | `401 Unauthorized` | `401` | Passed |
| 7 | Subsequent user registration | `POST /api/auth/register` | `201`, role `Developer` | `201`, role `Developer` | Passed |
| 8 | Admin creates project | `POST /api/projects` | `201 Created` | `201`, key `CORE` | Passed |
| 9 | Invalid MongoDB ObjectId | `GET /api/projects/not-a-valid-id` | `400 Bad Request` | `400` | Passed |
| 10 | Developer tries creating project | `POST /api/projects` | `403 Forbidden` | `403` | Passed |
| 11 | Admin creates task | `POST /api/tasks` | `201`, auto `issueKey` | `201`, `CORE-101` | Passed |
| 12 | Developer updates task status | `PATCH /api/tasks/:id/status` | `200`, status `In Progress` | `200`, `In Progress` | Passed |
| 13 | Developer reports a bug | `POST /api/bugs` | `201`, auto `issueKey` | `201`, `BUG-101` | Passed |
| 14 | Developer posts a comment | `POST /api/comments` | `201`, populated author | `201`, author `Dev User` | Passed |
| 15 | Dashboard statistics aggregation | `GET /api/dashboard/stats` | `200` with live counts | `200`, `totalProjects:1, totalTasks:1, inProgressTasks:1, openBugs:1` | Passed |
| 16 | NoSQL operator injection payload | `POST /api/auth/login` (`{"email":{"$gt":""}}`) | `400 Bad Request` | `400` (`Email must be a valid text string`) | Passed |

---

## Part 2: Postman & Frontend QA Checklist (Fill With Your Local Test Results)

Run these manual checks in Postman and your browser after starting `npm run dev`, and record your actual results:

| Area | Test Case | Expected Result | Actual Result (Fill After Testing) |
| :--- | :--- | :--- | :--- |
| Auth | Register, logout, and log back in via UI | Redirects to `/dashboard`, persists session | _[Pending your manual check]_ |
| Projects | Edit project deadline & members, then delete | Updates immediately and cascades cleanup on delete | _[Pending your manual check]_ |
| Tasks | Filter by priority, search keyword, toggle Overdue Only | Table updates with matching tasks | _[Pending your manual check]_ |
| Kanban | Drag card from `To Do` to `In Review` and reload | Card remains in `In Review` after reload | _[Pending your manual check]_ |
| Bugs | Report bug, change status to `Resolved` | `resolvedAt` date appears in Bug Details modal | _[Pending your manual check]_ |
| Mobile UI | Resize browser to 375px width | Sidebar collapses to drawer; tables scroll cleanly | _[Pending your manual check]_ |

---

## Part 3: Code0 VS Code Extension Activity Documentation Templates

> **Important**: Complete these activities directly inside the **Code0 VS Code extension** (`frigga.code0`) and replace the placeholder brackets below with your real prompts, observations, and outcomes before submitting to Frigga Cloud Labs.

### Activity 1: Creating / Reviewing Mongoose Database Models
- **Development Task**: _[e.g., Review Task and Bug Mongoose schemas and add compound indexes for status and project queries]_
- **Prompt Used in Code0**: _[Paste the exact prompt you entered into Code0]_
- **Code0 Assistance Received**: _[Summarize the code or index recommendations Code0 generated]_
- **What I Independently Verified**: _[e.g., Verified schema validation rules, enum values, and MongoDB query performance]_
- **Final Outcome**: _[Describe the final committed code change]_

### Activity 2: Building or Enhancing Express REST API Controllers
- **Development Task**: _[e.g., Implement task filtering by overdue date and assignee in taskController.js]_
- **Prompt Used in Code0**: _[Paste your exact Code0 prompt]_
- **Code0 Assistance Received**: _[Summarize the controller logic or middleware suggestions]_
- **What I Independently Verified**: _[e.g., Tested endpoint in Postman with valid, invalid, and unauthorized requests]_
- **Final Outcome**: _[Describe the working endpoint and status codes verified]_

### Activity 3: Generating and Improving React Components
- **Development Task**: _[e.g., Refactor Kanban card component or Task filter bar for mobile responsiveness]_
- **Prompt Used in Code0**: _[Paste your exact Code0 prompt]_
- **Code0 Assistance Received**: _[Summarize JSX / Tailwind improvements provided by Code0]_
- **What I Independently Verified**: _[e.g., Tested desktop and 375px mobile layouts in browser DevTools]_
- **Final Outcome**: _[Describe the UI improvement achieved]_

### Activity 4: Debugging Backend or Frontend Errors
- **Development Task**: _[e.g., Debug Mongoose pre-save hook / CORS / JWT middleware issue]_
- **Prompt Used in Code0**: _[Paste the error stack trace and prompt used in Code0]_
- **Code0 Assistance Received**: _[Summarize the root-cause analysis and fix suggested]_
- **What I Independently Verified**: _[e.g., Reproduced bug before fix and confirmed 200/201 response after fix]_
- **Final Outcome**: _[Describe resolution and regression check]_

### Activity 5: Code Refactoring & Maintainability
- **Development Task**: _[e.g., Extract reusable input validation helpers or centralized error handler]_
- **Prompt Used in Code0**: _[Paste your exact Code0 prompt]_
- **Code0 Assistance Received**: _[Summarize refactoring suggestions]_
- **What I Independently Verified**: _[e.g., Ran `npm run lint` and `npm run build` with zero errors]_
- **Final Outcome**: _[Describe cleaner structure and test confirmation]_
