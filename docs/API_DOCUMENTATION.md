# SprintDesk REST API Documentation

Base URL (Unified Dev/Prod): `/api`  
Base URL (Standalone Backend): `http://localhost:5000/api`

All protected routes accept either:
- `Authorization: Bearer <jwt_token>` header (recommended for Postman / API clients)
- `sprintdesk_token` `HttpOnly` cookie (used automatically by the browser SPA alongside `X-Requested-With: XMLHttpRequest`)

---

## 1. Health Check

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Returns service status, active database mode (`atlas` or `memory`), and timestamp. |

---

## 2. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/bootstrap-status` | Public | Returns `{ hasUsers: boolean }` to indicate if initial Admin has been created. |
| `POST` | `/api/auth/register` | Public | Registers a new user (`name`, `email`, `password`, optional `jobTitle`). First user becomes `Admin`; subsequent users default to `Developer`. Returns `201` with `{ token, user }`. |
| `POST` | `/api/auth/login` | Public | Authenticates `email` and `password` using `bcryptjs`. Returns `200` with `{ token, user }`. |
| `POST` | `/api/auth/logout` | Public | Clears the authentication cookie. |
| `GET` | `/api/auth/me` | Protected | Returns the currently authenticated user profile. |
| `PUT` | `/api/auth/profile` | Protected | Updates `name`, `jobTitle`, `avatarColor`, or changes password (`currentPassword`, `newPassword`). |

---

## 3. Team & Users (`/api/users`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | Protected | Lists all team members (passwords excluded) with task/bug workload counts. |
| `POST` | `/api/users` | Admin | Creates a new `Admin` or `Developer` user (`name`, `email`, `password`, `role`, `jobTitle`). |
| `PATCH` | `/api/users/:id/role` | Admin | Updates a user's `role` or `jobTitle`. Prevents demoting the last remaining Admin. |
| `DELETE` | `/api/users/:id` | Admin | Deletes a team member (cannot delete self or last Admin) and unassigns their tasks/bugs. |

---

## 4. Projects (`/api/projects`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/projects` | Protected | Lists all projects (Admin) or projects where user is owner/member (Developer), enriched with completion stats. |
| `GET` | `/api/projects/:id` | Protected | Fetches project details, assigned members, tasks, and bugs (requires Admin or project membership). |
| `POST` | `/api/projects` | Admin | Creates a project (`name`, `key`, `description`, `startDate`, `deadline`, `status`, `members`). |
| `PUT` | `/api/projects/:id` | Admin | Updates project metadata, status, dates, or members. |
| `DELETE` | `/api/projects/:id` | Admin | Deletes project and cascades deletion of its tasks, bugs, and comments. |

---

## 5. Tasks (`/api/tasks`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tasks` | Protected | Lists tasks with optional query params: `search`, `status`, `priority`, `assignee` (`Me` \| `Unassigned` \| `<userId>`), `project`, `overdue=true`, `sort` (`dueDate_asc` \| `dueDate_desc` \| `newest`). |
| `GET` | `/api/tasks/:id` | Protected | Fetches single task details (enforces project/assignee access). |
| `POST` | `/api/tasks` | Admin | Creates a new task (`title`, `description`, `project`, `assignee`, `priority`, `status`, `dueDate`). Auto-generates `issueKey` (e.g., `CGW-101`). |
| `PUT` | `/api/tasks/:id` | Admin | Updates any task field or reassigns developer. |
| `PATCH` | `/api/tasks/:id/status` | Admin / Project Member | Updates task status (`To Do`, `In Progress`, `In Review`, `Completed`) for Kanban and table transitions. |
| `DELETE` | `/api/tasks/:id` | Admin | Deletes a task and its comments. |

---

## 6. Bug Tracker (`/api/bugs`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/bugs` | Protected | Lists bug reports with optional query params: `search`, `severity`, `status`, `assignee`, `project`. |
| `GET` | `/api/bugs/:id` | Protected | Fetches single bug report details. |
| `POST` | `/api/bugs` | Protected | Reports a bug (`title`, `description`, `stepsToReproduce`, `project`, `severity`). Admins may also pass `assignee`. Auto-generates `issueKey` (e.g., `BUG-101`). |
| `PUT` / `PATCH` | `/api/bugs/:id` | Admin / Project Member | Updates resolution status (`Open`, `In Progress`, `Resolved`, `Closed`) and `stepsToReproduce`; Admins can also update `title`, `description`, `severity`, and `assignee`. Automatically records `resolvedAt` timestamp. |
| `DELETE` | `/api/bugs/:id` | Admin | Deletes bug report and associated comments. |

---

## 7. Comments (`/api/comments`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/comments?targetType=Task&targetId=...` | Protected | Returns chronological comments (`createdAt: 1`) with populated author details (`Task` or `Bug`). |
| `POST` | `/api/comments` | Protected | Posts a comment (`targetType`: `'Task' \| 'Bug'`, `targetId`, `text`). |
| `DELETE` | `/api/comments/:id` | Author / Admin | Deletes a comment. |

---

## 8. Dashboard & Workspace Seeding (`/api/dashboard`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/stats` | Protected | Computes real-time MongoDB aggregations for KPI cards, `tasksByStatus`, `tasksByPriority`, `projectProgress`, `recentTasks`, and `recentBugs`. |
| `POST` | `/api/dashboard/seed` | Admin | Populates sample projects, tasks, bugs, and comments if workspace has zero projects. Optional `developerPassword` creates two sample Developer accounts. |

---

## Standard Error Responses

| Status Code | Meaning |
| :--- | :--- |
| `400` | Validation error, invalid MongoDB ObjectId format, or malformed input |
| `401` | Missing, invalid, or expired JWT token; invalid login credentials |
| `403` | Role authorization failure or unauthorized project/task access |
| `404` | Requested resource or API route does not exist |
| `409` | Duplicate unique value (e.g., email address or project key already exists) |
| `500` | Unexpected server error (internal stack details hidden in production) |
