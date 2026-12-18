# SprintDesk Technical Learning & Interview Preparation Guide

This guide explains every module in SprintDesk in clear, practical language so you can explain the entire MERN architecture confidently in your **Frigga Cloud Labs** interview.

---

## Part 1: 2-Minute Interview Project Pitch

> "SprintDesk is a full-stack MERN project management and issue tracking platform I built for software engineering teams. The problem it solves is replacing scattered spreadsheets and chat threads with one structured workspace where Admins manage projects and assignments, and Developers track tasks on a Kanban board, report bugs, and collaborate via comments.
>
> On the backend, I built a REST API using Node.js and Express organized in an MVC structure—separating routes, controllers, middleware, validators, and Mongoose models. Authentication uses `bcryptjs` to hash passwords and JSON Web Tokens (JWT) stored in `HttpOnly` cookies and in-memory `Authorization` headers, paired with role-based middleware distinguishing `Admin` and `Developer` permissions.
>
> On the database side, I designed five MongoDB collections—Users, Projects, Tasks, Bugs, and Comments—connected with `ObjectId` references and indexes on status, priority, assignee, and due dates. The dashboard calculates real metrics like completion percentage and overdue tasks using live database queries and aggregations.
>
> On the frontend, I built a responsive React SPA with Vite, React Router, Axios, and Tailwind CSS, featuring protected routes, filterable task tables, a 4-column Kanban board, a bug tracker, and team management."

---

## Part 2: Module-by-Module Simple Explanations

### Module 1: Database & Mongoose Models (`server/models/`)
- **What we built**: 5 schemas (`User`, `Project`, `Task`, `Bug`, `Comment`).
- **Why we built it**: To give MongoDB (which is schemaless by default) strict structure, validation rules, and relationships.
- **How it works internally**: When we call `Project.find().populate('members')`, Mongoose reads the `ObjectId`s stored in `members` and automatically fetches the matching `User` documents. `User.js` also runs a `pre('save')` hook that hashes the password with `bcryptjs` before saving to MongoDB, and `select: false` ensures password hashes are never returned in queries.
- **Common errors**: Returning `CastError` (500) when someone passes a malformed ID—solved by our `validateObjectId` middleware returning `400`.

### Module 2: Authentication & Security (`authController.js`, `authMiddleware.js`)
- **What we built**: Register, Login, Logout, Profile, `protect` middleware, and `authorize('Admin')` RBAC middleware.
- **Frontend-to-backend flow**: User submits login form -> Axios `POST /api/auth/login` -> Server compares password hash with `bcrypt.compare()` -> Server signs JWT with `JWT_SECRET` -> Server returns JWT + sets `HttpOnly` cookie -> React `AuthContext` stores user in state and keeps token in memory (not `localStorage`) -> Every subsequent Axios call includes the token -> `protect` middleware verifies the signature and attaches `req.user`.
- **Common errors**: Forgetting `select('+password')` during login (causes `bcrypt.compare` to receive `undefined`) or exposing passwords in JSON responses.

### Module 3: Projects, Tasks & Kanban (`projectController.js`, `taskController.js`)
- **What we built**: Project CRUD, Task CRUD, search/filter/sort query parameters, and `PATCH /api/tasks/:id/status`.
- **How it works internally**: The frontend sends filters like `?status=In%20Progress&overdue=true&sort=dueDate_asc`. The controller builds a safe MongoDB filter object using validated enums and escaped regex, then runs `Task.find(query).populate(...).sort(...)`.
- **Why separate `PATCH /:id/status`?** Because Developers are allowed to move their assigned tasks across Kanban columns (`To Do` -> `In Progress` -> `In Review` -> `Completed`) without needing full Admin edit permissions to delete or reassign tasks.

### Module 4: Bug Tracker & Comments (`bugController.js`, `commentController.js`)
- **What we built**: Bug reporting with severity (`Low` to `Critical`), reproduction steps, automatic `resolvedAt` timestamping, and chronological comments for both Tasks and Bugs.
- **Database interaction**: `Comment` stores `targetType` (`'Task'` or `'Bug'`) and references `task` or `bug` plus `author`, indexed by `{ task: 1, createdAt: 1 }` so comments always load quickly in chronological order.

### Module 5: Dashboard Analytics (`dashboardController.js`)
- **What we built**: Real-time statistics and 3 visualizations (`Tasks by Status`, `Tasks by Priority`, `Project Progress`).
- **How it works internally**: Instead of hardcoding numbers, `GET /api/dashboard/stats` queries MongoDB for projects, tasks, bugs, and users accessible to the signed-in user, counts overdue tasks (`dueDate < new Date() && status !== 'Completed'`), and calculates `completionPercentage = Math.round((completed / total) * 100)`.

---

## Part 3: 20 Project-Specific Interview Questions & Answers

1. **Why did you choose the MERN stack for SprintDesk?**
   JavaScript across both React frontend and Node/Express backend simplifies data modeling (JSON everywhere), speeds up development, and lets Mongoose handle structured MongoDB validation cleanly.
2. **How do you prevent plain-text passwords from ever being stored or leaked?**
   A Mongoose `pre('save')` hook hashes passwords with `bcryptjs` (salt rounds = 10), `select: false` hides the field from default queries, and `toJSON` removes `password` before sending JSON responses.
3. **Explain how JWT authentication works in SprintDesk.**
   On login, the server signs a token containing the user's `_id` using `JWT_SECRET`. On protected requests, `protect` middleware verifies the signature, fetches the user from MongoDB, and attaches `req.user`.
4. **Why not store JWTs in `localStorage`?**
   `localStorage` is readable by any JavaScript running on the page (vulnerable to XSS). Keeping the token in React memory alongside an `HttpOnly` cookie prevents client scripts from reading credentials from storage.
5. **How did you implement Role-Based Access Control (RBAC)?**
   `User` has a `role` field (`Admin` or `Developer`). After `protect` authenticates the user, `authorize('Admin')` checks `req.user.role` and returns `403 Forbidden` if unauthorized.
6. **What can an Admin do that a Developer cannot?**
   Admins can create/edit/delete projects, create/delete tasks, assign tasks/bugs to developers, and add/remove team members or change roles. Developers view their accessible projects/tasks, update task/bug statuses, report bugs, and post comments.
7. **How does the Kanban board persist status changes?**
   Moving a card calls `PATCH /api/tasks/:id/status` with the new status. We update React state optimistically for instant feedback and roll back with an error toast if the API fails.
8. **How do you calculate overdue tasks?**
   A task is overdue when `status !== 'Completed'` and `dueDate < currentTimestamp`. Both the backend dashboard stats and frontend `isTaskOverdue` helper enforce this exact rule.
9. **How did you design database relationships in MongoDB?**
   We normalized data into 5 collections (`Users`, `Projects`, `Tasks`, `Bugs`, `Comments`) linked via `ObjectId` references and populated on read, avoiding duplicate user or project copies.
10. **What indexes did you add in Mongoose and why?**
    Unique indexes on `User.email`, `Project.key`, `Task.issueKey`, and `Bug.issueKey` prevent duplicates; compound indexes like `{ project: 1, status: 1 }` and `{ task: 1, createdAt: 1 }` speed up filtered queries and comment threads.
11. **How do you handle invalid MongoDB IDs like `/api/projects/123`?**
    Our `validateObjectId` middleware checks `mongoose.Types.ObjectId.isValid(id)` before hitting the database and returns `400 Bad Request` cleanly instead of crashing with a 500 error.
12. **How do you prevent NoSQL injection attacks?**
    Our `inputValidators.js` asserts that inputs like `email` and `search` are primitive strings (rejecting objects like `{"$gt": ""}` with `400`), escapes regex characters, and whitelists allowed fields instead of passing raw `req.body` to Mongoose.
13. **What happens when a project is deleted?**
    `deleteProject` cascades deletion cleanly: it finds all tasks and bugs in that project, deletes their comments, deletes the tasks and bugs, and removes the project document.
14. **How does `asyncHandler` improve Express controllers?**
    Express 4 does not automatically catch rejected promises in `async` route handlers. `asyncHandler` wraps controllers and forwards any thrown error to `next(err)` so our centralized `errorMiddleware` handles it consistently.
15. **How did you structure your centralized error handler?**
    `errorMiddleware.js` catches `AppError`, Mongoose `ValidationError` (400), `CastError` (400), duplicate key `11000` (409), and `JsonWebTokenError` (401), returning clean JSON `{ success: false, message }` without leaking stack traces in production.
16. **How are issue keys like `CGW-101` and `BUG-101` generated?**
    Before creating a task or bug, the controller inspects existing issue keys in that scope, finds the highest numeric suffix, and increments it by 1 so keys remain readable and unique even if older items are deleted.
17. **How does the frontend organize API calls?**
    All HTTP calls go through a central Axios instance (`src/services/api.js`) configured with `baseURL`, `withCredentials: true`, and a request interceptor that attaches the in-memory `Authorization: Bearer` token.
18. **How do you handle loading, empty, and error states in React?**
    Every data page tracks `loading`, `error`, and data arrays, rendering skeleton placeholders while fetching, an `EmptyState` component with a primary action when empty, and toast/alert feedback on errors.
19. **How did you configure CORS safely?**
    Instead of wildcard `*` (which breaks credentials and weakens security), `server/app.js` checks incoming `Origin` headers against configured frontend URLs (`CLIENT_URL`, `APP_URL`, localhost).
20. **How does SprintDesk work both in local preview and in production MongoDB Atlas?**
    `server/config/db.js` connects directly to `process.env.MONGODB_URI` when configured (Atlas), and falls back to `mongodb-memory-server` when `MONGODB_URI` is empty so reviewers can test real Mongoose operations immediately.

---

## Part 4: Core Full-Stack Quick Revision

- **HTTP Methods**: `GET` (read), `POST` (create), `PUT` (replace/full update), `PATCH` (partial update like task status), `DELETE` (remove).
- **Status Codes**: `200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized` (not logged in), `403 Forbidden` (logged in but lacks role/permission), `404 Not Found`, `409 Conflict` (duplicate email/key), `500 Server Error`.
- **Middleware**: Functions executing between request arrival and route handler (`req, res, next`) used for auth (`protect`), role checks (`authorize`), body parsing (`express.json`), and error handling (`(err, req, res, next)`).
- **Protected Routes (Frontend)**: A wrapper component checking `AuthContext`; renders `<Navigate to="/login" />` if unauthenticated.
