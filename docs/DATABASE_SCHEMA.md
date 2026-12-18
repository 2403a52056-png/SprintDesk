# SprintDesk Database Schema & Relationships

SprintDesk uses **MongoDB** with **Mongoose ODM**, modeling five normalized collections connected via `ObjectId` references (`ref`).

---

## 1. Entity Relationship Overview

```
User (1) --------< (N) Project (owner)
User (N) >-------< (N) Project (members)
Project (1) -----< (N) Task
User (1) --------< (N) Task (assignee / reporter)
Project (1) -----< (N) Bug
User (1) --------< (N) Bug (assignee / reporter)
Task (1) --------< (N) Comment
Bug (1) ---------< (N) Comment
User (1) --------< (N) Comment (author)
```

### Why ObjectId References Instead of Embedding?
- **No unnecessary duplication**: Updating a user's name or avatar color automatically reflects across all tasks, bugs, projects, and comments via Mongoose `.populate()`.
- **Bounded document size**: Tasks, bugs, and comments grow independently without risking MongoDB's 16 MB per-document limit.
- **Fast aggregations**: Dashboard metrics query `Task` and `Bug` collections directly using indexed fields (`project`, `status`, `priority`, `dueDate`).

---

## 2. Collection Schemas & Indexes

### A. `users` (`server/models/User.js`)
| Field | Type | Validation / Options |
| :--- | :--- | :--- |
| `name` | String | Required, trimmed, 2–80 chars |
| `email` | String | Required, unique, lowercase, email regex |
| `password` | String | Required, min 6 chars, `select: false`, hashed with `bcryptjs` (`pre('save')`) |
| `role` | String | Enum: `['Admin', 'Developer']`, default `'Developer'` |
| `jobTitle` | String | Max 80 chars, default `'Software Engineer'` |
| `avatarColor` | String | Hex string, default `'#4F46E5'` |
| `createdAt`, `updatedAt` | Date | Automatic Mongoose timestamps |

**Indexes**: `{ email: 1 }` (unique), `{ role: 1 }`

---

### B. `projects` (`server/models/Project.js`)
| Field | Type | Validation / Options |
| :--- | :--- | :--- |
| `name` | String | Required, 2–120 chars |
| `key` | String | Required, unique, uppercase, regex `/^[A-Z0-9]{2,8}$/` |
| `description` | String | Required, max 2000 chars |
| `startDate` | Date | Required |
| `deadline` | Date | Required, validated `>= startDate` |
| `status` | String | Enum: `['Planning', 'Active', 'On Hold', 'Completed']` |
| `owner` | ObjectId | Required, `ref: 'User'` |
| `members` | `[ObjectId]` | Array of `ref: 'User'` |
| `createdAt`, `updatedAt` | Date | Automatic Mongoose timestamps |

**Indexes**: `{ key: 1 }` (unique), `{ owner: 1 }`, `{ members: 1 }`, `{ status: 1 }`

---

### C. `tasks` (`server/models/Task.js`)
| Field | Type | Validation / Options |
| :--- | :--- | :--- |
| `issueKey` | String | Required, unique, uppercase (e.g., `CGW-101`) |
| `title` | String | Required, 2–160 chars |
| `description` | String | Optional, max 3000 chars |
| `project` | ObjectId | Required, `ref: 'Project'` |
| `assignee` | ObjectId | Optional, `ref: 'User'` |
| `reporter` | ObjectId | Required, `ref: 'User'` |
| `priority` | String | Enum: `['Low', 'Medium', 'High', 'Critical']` |
| `status` | String | Enum: `['To Do', 'In Progress', 'In Review', 'Completed']` |
| `dueDate` | Date | Required |
| `createdAt`, `updatedAt` | Date | Automatic Mongoose timestamps |

**Indexes**: `{ issueKey: 1 }` (unique), `{ project: 1, status: 1 }`, `{ assignee: 1, status: 1 }`, `{ priority: 1 }`, `{ dueDate: 1 }`

---

### D. `bugs` (`server/models/Bug.js`)
| Field | Type | Validation / Options |
| :--- | :--- | :--- |
| `issueKey` | String | Required, unique, uppercase (e.g., `BUG-101`) |
| `title` | String | Required, 2–160 chars |
| `description` | String | Required, max 3000 chars |
| `stepsToReproduce` | String | Optional, max 2000 chars |
| `project` | ObjectId | Required, `ref: 'Project'` |
| `assignee` | ObjectId | Optional, `ref: 'User'` |
| `reporter` | ObjectId | Required, `ref: 'User'` |
| `severity` | String | Enum: `['Low', 'Medium', 'High', 'Critical']` |
| `status` | String | Enum: `['Open', 'In Progress', 'Resolved', 'Closed']` |
| `resolvedAt` | Date | Nullable, set automatically when status becomes `Resolved` or `Closed` |
| `createdAt`, `updatedAt` | Date | Automatic Mongoose timestamps |

**Indexes**: `{ issueKey: 1 }` (unique), `{ project: 1, status: 1 }`, `{ severity: 1 }`, `{ assignee: 1 }`

---

### E. `comments` (`server/models/Comment.js`)
| Field | Type | Validation / Options |
| :--- | :--- | :--- |
| `text` | String | Required, 1–2000 chars |
| `author` | ObjectId | Required, `ref: 'User'` |
| `targetType` | String | Enum: `['Task', 'Bug']`, required |
| `task` | ObjectId | `ref: 'Task'`, nullable |
| `bug` | ObjectId | `ref: 'Bug'`, nullable |
| `createdAt`, `updatedAt` | Date | Automatic Mongoose timestamps |

**Indexes**: `{ task: 1, createdAt: 1 }`, `{ bug: 1, createdAt: 1 }`
