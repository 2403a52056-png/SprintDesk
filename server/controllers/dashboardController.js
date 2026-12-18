import { Bug } from '../models/Bug.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { seedRichWorkspace } from '../services/demoWorkspaceService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertValidPassword } from '../validators/inputValidators.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const projectFilter =
    req.user.role === 'Admin'
      ? {}
      : { $or: [{ owner: req.user._id }, { members: req.user._id }] };

  const projects = await Project.find(projectFilter).sort({ createdAt: -1 }).lean();
  const projectIds = projects.map((p) => p._id);

  const taskFilter =
    req.user.role === 'Admin'
      ? {}
      : { $or: [{ project: { $in: projectIds } }, { assignee: req.user._id }] };

  const bugFilter =
    req.user.role === 'Admin'
      ? {}
      : {
          $or: [
            { project: { $in: projectIds } },
            { assignee: req.user._id },
            { reporter: req.user._id },
          ],
        };

  const now = new Date();

  const [tasks, bugs, totalTeamMembers] = await Promise.all([
    Task.find(taskFilter)
      .populate('project', 'name key')
      .populate('assignee', 'name email role avatarColor')
      .populate('reporter', 'name email')
      .sort({ updatedAt: -1 })
      .lean(),
    Bug.find(bugFilter)
      .populate('project', 'name key')
      .populate('assignee', 'name email role avatarColor')
      .populate('reporter', 'name email role')
      .sort({ createdAt: -1 })
      .lean(),
    User.countDocuments(),
  ]);

  const totalProjects = projects.length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status === 'To Do').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const inReviewTasks = tasks.filter((t) => t.status === 'In Review').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < now
  ).length;
  const highPriorityTasks = tasks.filter(
    (t) => t.status !== 'Completed' && (t.priority === 'High' || t.priority === 'Critical')
  ).length;

  const taskCompletionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const openBugs = bugs.filter((b) => b.status === 'Open' || b.status === 'In Progress').length;
  const criticalBugs = bugs.filter(
    (b) => b.severity === 'Critical' && b.status !== 'Resolved' && b.status !== 'Closed'
  ).length;

  const tasksByStatus = [
    { status: 'To Do', count: pendingTasks },
    { status: 'In Progress', count: inProgressTasks },
    { status: 'In Review', count: inReviewTasks },
    { status: 'Completed', count: completedTasks },
  ];

  const tasksByPriority = ['Low', 'Medium', 'High', 'Critical'].map((priority) => ({
    priority,
    count: tasks.filter((t) => t.priority === priority).length,
  }));

  const projectProgress = projects.map((project) => {
    const projectTasks = tasks.filter((t) => String(t.project?._id) === String(project._id));
    const done = projectTasks.filter((t) => t.status === 'Completed').length;
    const total = projectTasks.length;
    return {
      _id: project._id,
      name: project.name,
      key: project.key,
      status: project.status,
      deadline: project.deadline,
      totalTasks: total,
      completedTasks: done,
      progress: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  res.status(200).json({
    success: true,
    stats: {
      totalProjects,
      totalTasks,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      inReviewTasks,
      overdueTasks,
      highPriorityTasks,
      totalTeamMembers,
      taskCompletionPercentage,
      openBugs,
      criticalBugs,
    },
    charts: {
      tasksByStatus,
      tasksByPriority,
      projectProgress,
    },
    recentTasks: tasks.slice(0, 6),
    recentBugs: bugs.slice(0, 6),
  });
});

export const seedSampleWorkspace = asyncHandler(async (req, res) => {
  let devPassword = null;
  if (req.body?.developerPassword) {
    devPassword = assertValidPassword(req.body.developerPassword);
  }

  const result = await seedRichWorkspace({
    primaryAdmin: req.user,
    demoPassword: devPassword,
  });

  if (!result.seeded) {
    return res.status(200).json({
      success: true,
      message: result.reason || 'Workspace already contains project data',
      seeded: false,
    });
  }

  return res.status(201).json({
    success: true,
    message: 'Full SprintDesk demo projects, tasks, bugs, and comments loaded in MongoDB',
    seeded: true,
  });
});
