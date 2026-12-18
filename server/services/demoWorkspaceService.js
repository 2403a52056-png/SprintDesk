import { Bug } from '../models/Bug.js';
import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';

export const DEMO_ACCOUNT_DIRECTORY = [
  {
    name: 'Ananya Verma',
    email: 'admin@sprintdesk.io',
    role: 'Admin',
    jobTitle: 'Engineering Lead',
    avatarColor: '#4F46E5',
  },
  {
    name: 'Aarav Nair',
    email: 'aarav.dev@sprintdesk.io',
    role: 'Developer',
    jobTitle: 'Backend Engineer',
    avatarColor: '#0284C7',
  },
  {
    name: 'Maya Lin',
    email: 'maya.dev@sprintdesk.io',
    role: 'Developer',
    jobTitle: 'Frontend Engineer',
    avatarColor: '#059669',
  },
  {
    name: 'Karthik Rao',
    email: 'karthik.qa@sprintdesk.io',
    role: 'Developer',
    jobTitle: 'QA & Release Engineer',
    avatarColor: '#7C3AED',
  },
];

const daysFromNow = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
};

export const ensureDemoAccounts = async (demoPassword) => {
  const createdOrExisting = [];
  for (const profile of DEMO_ACCOUNT_DIRECTORY) {
    let user = await User.findOne({ email: profile.email });
    if (!user && demoPassword) {
      user = await User.create({
        ...profile,
        password: demoPassword,
      });
    }
    if (user) {
      createdOrExisting.push(user);
    }
  }
  return createdOrExisting;
};

/**
 * @param {{ primaryAdmin?: any, demoPassword?: string | null }} [options]
 */
export const seedRichWorkspace = async ({ primaryAdmin = null, demoPassword = null } = {}) => {
  if (demoPassword) {
    await ensureDemoAccounts(demoPassword);
  }

  const allUsers = await User.find().sort({ role: 1, createdAt: 1 }).lean();
  const adminUser =
    primaryAdmin || allUsers.find((u) => u.role === 'Admin') || allUsers[0];

  if (!adminUser) {
    return { seeded: false, reason: 'No users found' };
  }

  const existingProjectKeys = new Set(
    (await Project.find().select('key').lean()).map((p) => p.key)
  );
  if (existingProjectKeys.size >= 4) {
    return { seeded: false, reason: 'Workspace already populated' };
  }

  const allMemberIds = allUsers.map((u) => u._id);
  const devUsers = allUsers.filter((u) => u.role === 'Developer');
  const pool = devUsers.length > 0 ? devUsers : allUsers;
  const pickUser = (idx) => pool[idx % pool.length]._id;

  const projectDefinitions = [
    {
      name: 'Cloud Gateway v2',
      key: 'CGW',
      description:
        'High-throughput API gateway modernization with JWT edge verification, rate limiting, and zero-downtime routing.',
      startDate: daysFromNow(-24),
      deadline: daysFromNow(16),
      status: 'Active',
    },
    {
      name: 'SprintDesk Telemetry',
      key: 'SDT',
      description:
        'Real-time sprint velocity analytics, burndown aggregations, and automated SLA alerting for engineering leads.',
      startDate: daysFromNow(-18),
      deadline: daysFromNow(28),
      status: 'Active',
    },
    {
      name: 'Billing Ledger Sync',
      key: 'BLS',
      description:
        'Idempotent webhook ingestion and invoice reconciliation pipeline for enterprise cloud subscriptions.',
      startDate: daysFromNow(-30),
      deadline: daysFromNow(9),
      status: 'Planning',
    },
    {
      name: 'Mobile Auth SDK',
      key: 'MAS',
      description:
        'Cross-platform biometric session token refresh library and PKCE flow module for iOS and Android clients.',
      startDate: daysFromNow(-40),
      deadline: daysFromNow(-2),
      status: 'Completed',
    },
  ];

  const projectMap = {};
  for (const def of projectDefinitions) {
    let proj = await Project.findOne({ key: def.key });
    if (!proj) {
      proj = await Project.create({
        ...def,
        owner: adminUser._id,
        members: allMemberIds,
      });
    }
    projectMap[def.key] = proj;
  }

  const existingTaskKeys = new Set(
    (await Task.find().select('issueKey').lean()).map((t) => t.issueKey)
  );

  const taskDefinitions = [
    {
      issueKey: 'CGW-101',
      title: 'Implement JWT signature rotation middleware',
      description:
        'Support dual-key verification window during secret rotation so active user sessions remain valid without downtime.',
      project: projectMap.CGW._id,
      assignee: pickUser(0),
      priority: 'Critical',
      status: 'Completed',
      dueDate: daysFromNow(-5),
    },
    {
      issueKey: 'CGW-102',
      title: 'Configure per-tenant token bucket rate limiter',
      description:
        'Enforce 1,000 req/min burst caps on public API gateways with standard X-RateLimit headers.',
      project: projectMap.CGW._id,
      assignee: pickUser(0),
      priority: 'High',
      status: 'In Progress',
      dueDate: daysFromNow(3),
    },
    {
      issueKey: 'CGW-103',
      title: 'Audit CORS allowlist for regional edge nodes',
      description:
        'Verify preflight responses validate origins strictly without wildcard credentials on authenticated endpoints.',
      project: projectMap.CGW._id,
      assignee: pickUser(1),
      priority: 'High',
      status: 'To Do',
      dueDate: daysFromNow(-2),
    },
    {
      issueKey: 'CGW-104',
      title: 'Write integration tests for 401/403 RBAC paths',
      description:
        'Cover expired tokens, missing Authorization headers, and Developer vs. Admin permission boundaries.',
      project: projectMap.CGW._id,
      assignee: pickUser(2),
      priority: 'Medium',
      status: 'In Review',
      dueDate: daysFromNow(4),
    },
    {
      issueKey: 'SDT-101',
      title: 'Build MongoDB aggregation pipeline for sprint velocity',
      description:
        'Aggregate completed tasks per project and compute live completion percentage server-side.',
      project: projectMap.SDT._id,
      assignee: pickUser(0),
      priority: 'High',
      status: 'Completed',
      dueDate: daysFromNow(-4),
    },
    {
      issueKey: 'SDT-102',
      title: 'Refine responsive Kanban board column transitions',
      description:
        'Provide accessible status dropdowns alongside drag-and-drop with optimistic UI rollback on error.',
      project: projectMap.SDT._id,
      assignee: pickUser(1),
      priority: 'Medium',
      status: 'In Progress',
      dueDate: daysFromNow(5),
    },
    {
      issueKey: 'SDT-103',
      title: 'Add overdue task filter and due-date sorting',
      description:
        'Allow engineering leads to isolate overdue sprint deliverables and sort by soonest deadline.',
      project: projectMap.SDT._id,
      assignee: pickUser(1),
      priority: 'Low',
      status: 'Completed',
      dueDate: daysFromNow(-1),
    },
    {
      issueKey: 'SDT-104',
      title: 'Document REST endpoints for Postman QA collection',
      description:
        'Publish request/response schemas and HTTP status matrices for all SprintDesk endpoints.',
      project: projectMap.SDT._id,
      assignee: pickUser(2),
      priority: 'Low',
      status: 'To Do',
      dueDate: daysFromNow(9),
    },
    {
      issueKey: 'BLS-101',
      title: 'Verify HMAC webhook signatures before queue dispatch',
      description:
        'Reject tampered billing payloads with HTTP 401 and record structured validation reasons.',
      project: projectMap.BLS._id,
      assignee: pickUser(0),
      priority: 'Critical',
      status: 'To Do',
      dueDate: daysFromNow(-1),
    },
    {
      issueKey: 'BLS-102',
      title: 'Map idempotency keys on invoice settlement',
      description:
        'Add unique compound index in Mongoose to block duplicate ledger settlement entries.',
      project: projectMap.BLS._id,
      assignee: pickUser(2),
      priority: 'High',
      status: 'Completed',
      dueDate: daysFromNow(2),
    },
    {
      issueKey: 'BLS-103',
      title: 'Implement retry backoff worker for failed invoices',
      description:
        'Use exponential backoff (1m, 5m, 30m) for transient downstream ledger timeouts.',
      project: projectMap.BLS._id,
      assignee: pickUser(0),
      priority: 'Medium',
      status: 'In Review',
      dueDate: daysFromNow(7),
    },
    {
      issueKey: 'MAS-101',
      title: 'Finalize PKCE refresh token rotation flow',
      description:
        'Completed security review and published v1.4.0 SDK release notes for mobile engineering teams.',
      project: projectMap.MAS._id,
      assignee: pickUser(1),
      priority: 'High',
      status: 'Completed',
      dueDate: daysFromNow(-6),
    },
  ];

  const createdTasks = [];
  for (const t of taskDefinitions) {
    if (!existingTaskKeys.has(t.issueKey)) {
      const created = await Task.create({ ...t, reporter: adminUser._id });
      createdTasks.push(created);
    }
  }

  const existingBugKeys = new Set(
    (await Bug.find().select('issueKey').lean()).map((b) => b.issueKey)
  );

  const bugDefinitions = [
    {
      issueKey: 'BUG-101',
      title: 'Kanban status dropdown clips behind sticky header on Safari',
      description:
        'When opening the status selector on the top card in a column, the native menu clips near the sticky toolbar.',
      stepsToReproduce:
        '1. Open Kanban Board\n2. Click status selector on the first card\n3. Observe viewport overlap.',
      project: projectMap.SDT._id,
      assignee: pickUser(1),
      severity: 'Medium',
      status: 'In Progress',
    },
    {
      issueKey: 'BUG-102',
      title: 'Gateway returns 500 instead of 400 on malformed ObjectId query',
      description:
        'Passing an invalid 12-character project ID to /api/tasks triggers a Mongoose CastError unless validated first.',
      stepsToReproduce:
        '1. Send GET /api/tasks?project=invalid123\n2. Inspect HTTP response status code and payload.',
      project: projectMap.CGW._id,
      assignee: pickUser(0),
      severity: 'Critical',
      status: 'Open',
    },
    {
      issueKey: 'BUG-103',
      title: 'Duplicate email registration returns generic Mongo error',
      description:
        'MongoDB E11000 duplicate key error must map cleanly to HTTP 409 Conflict with actionable message.',
      stepsToReproduce:
        '1. Register twice using the same email address\n2. Inspect returned JSON error message.',
      project: projectMap.CGW._id,
      assignee: pickUser(0),
      severity: 'High',
      status: 'Resolved',
      resolvedAt: daysFromNow(-2),
    },
    {
      issueKey: 'BUG-104',
      title: 'Overdue indicator badge misses midnight UTC boundary',
      description:
        'Tasks due on the previous UTC day briefly showed as on-track when viewed from UTC+5:30.',
      stepsToReproduce:
        '1. Create a task due yesterday\n2. View Tasks table from IST timezone\n3. Check Overdue status.',
      project: projectMap.SDT._id,
      assignee: pickUser(2),
      severity: 'High',
      status: 'Open',
    },
    {
      issueKey: 'BUG-105',
      title: 'Webhook retry queue drops custom X-Request-Id header',
      description:
        'Trace correlation IDs are missing on second retry attempt in billing worker logs.',
      stepsToReproduce:
        '1. Trigger a simulated 503 downstream timeout\n2. Inspect retry attempt headers.',
      project: projectMap.BLS._id,
      assignee: pickUser(0),
      severity: 'Low',
      status: 'Closed',
      resolvedAt: daysFromNow(-4),
    },
  ];

  const createdBugs = [];
  for (const b of bugDefinitions) {
    if (!existingBugKeys.has(b.issueKey)) {
      const created = await Bug.create({ ...b, reporter: pickUser(2) });
      createdBugs.push(created);
    }
  }

  // Add rich chronological comments on newly created tasks and bugs
  const commentEntries = [];
  if (createdTasks[0]) {
    commentEntries.push(
      {
        text: 'Verified key rotation in staging with zero dropped requests during the 5-minute overlap window.',
        author: adminUser._id,
        targetType: 'Task',
        task: createdTasks[0]._id,
      },
      {
        text: 'Confirmed backwards-compatibility tests pass for active mobile clients.',
        author: pickUser(2),
        targetType: 'Task',
        task: createdTasks[0]._id,
      }
    );
  }
  if (createdTasks[1]) {
    commentEntries.push({
      text: 'Rate limiter headers (X-RateLimit-Remaining, Retry-After) are now wired into Express middleware.',
      author: pickUser(0),
      targetType: 'Task',
      task: createdTasks[1]._id,
    });
  }
  if (createdTasks[2]) {
    commentEntries.push({
      text: 'Need security sign-off on *.run.app preview origins before closing this audit.',
      author: pickUser(1),
      targetType: 'Task',
      task: createdTasks[2]._id,
    });
  }
  if (createdBugs[0]) {
    commentEntries.push({
      text: 'Reproduced on Safari 18 — adjusting sticky header z-index layering.',
      author: pickUser(1),
      targetType: 'Bug',
      bug: createdBugs[0]._id,
    });
  }
  if (createdBugs[1]) {
    commentEntries.push(
      {
        text: 'Added explicit validateObjectId middleware and query param ObjectId check.',
        author: pickUser(0),
        targetType: 'Bug',
        bug: createdBugs[1]._id,
      },
      {
        text: 'Verified via Postman: invalid IDs now return clean HTTP 400 Bad Request.',
        author: pickUser(2),
        targetType: 'Bug',
        bug: createdBugs[1]._id,
      }
    );
  }

  if (commentEntries.length > 0) {
    await Comment.create(commentEntries);
  }

  return {
    seeded: true,
    projectsCount: Object.keys(projectMap).length,
    tasksAdded: createdTasks.length,
    bugsAdded: createdBugs.length,
  };
};
