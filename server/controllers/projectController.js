import { Bug } from '../models/Bug.js';
import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertEnum,
  assertObjectId,
  assertPlainString,
  assertValidDate,
} from '../validators/inputValidators.js';

const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed'];

export const userHasProjectAccess = (project, user) => {
  if (user.role === 'Admin') return true;
  const userId = String(user._id);
  const ownerId = project.owner?._id ? String(project.owner._id) : String(project.owner);
  if (ownerId === userId) return true;
  return (project.members || []).some((m) => {
    const memberId = m?._id ? String(m._id) : String(m);
    return memberId === userId;
  });
};

export const getProjects = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'Admin'
      ? {}
      : { $or: [{ owner: req.user._id }, { members: req.user._id }] };

  const projects = await Project.find(filter)
    .populate('owner', 'name email role jobTitle avatarColor')
    .populate('members', 'name email role jobTitle avatarColor')
    .sort({ createdAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);

  const [taskStats, bugStats] = await Promise.all([
    Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
        },
      },
    ]),
    Bug.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          totalBugs: { $sum: 1 },
          openBugs: {
            $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress']] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const taskMap = new Map(taskStats.map((s) => [String(s._id), s]));
  const bugMap = new Map(bugStats.map((s) => [String(s._id), s]));

  const enriched = projects.map((p) => {
    const id = String(p._id);
    const t = taskMap.get(id) || { totalTasks: 0, completedTasks: 0 };
    const b = bugMap.get(id) || { totalBugs: 0, openBugs: 0 };
    const progress = t.totalTasks > 0 ? Math.round((t.completedTasks / t.totalTasks) * 100) : 0;
    return {
      ...p,
      stats: {
        totalTasks: t.totalTasks,
        completedTasks: t.completedTasks,
        totalBugs: b.totalBugs,
        openBugs: b.openBugs,
        progress,
      },
    };
  });

  res.status(200).json({
    success: true,
    projects: enriched,
  });
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('owner', 'name email role jobTitle avatarColor')
    .populate('members', 'name email role jobTitle avatarColor');

  if (!project) {
    throw new AppError('Project not found', 404);
  }

  if (!userHasProjectAccess(project, req.user)) {
    throw new AppError('You do not have permission to view this project', 403);
  }

  const [tasks, bugs] = await Promise.all([
    Task.find({ project: project._id })
      .populate('assignee', 'name email role avatarColor')
      .populate('reporter', 'name email')
      .sort({ dueDate: 1 }),
    Bug.find({ project: project._id })
      .populate('assignee', 'name email role avatarColor')
      .populate('reporter', 'name email')
      .sort({ createdAt: -1 }),
  ]);

  res.status(200).json({
    success: true,
    project,
    tasks,
    bugs,
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const name = assertPlainString(req.body.name, 'Project name', { min: 2, max: 120 });
  const rawKey = assertPlainString(req.body.key, 'Project key', { min: 2, max: 8 }).toUpperCase();
  if (!/^[A-Z0-9]{2,8}$/.test(rawKey)) {
    throw new AppError('Project key must contain 2 to 8 uppercase letters or numbers', 400);
  }
  const description = assertPlainString(req.body.description, 'Project description', {
    min: 5,
    max: 2000,
  });
  const startDate = assertValidDate(req.body.startDate, 'Start date');
  const deadline = assertValidDate(req.body.deadline, 'Deadline');

  if (deadline < startDate) {
    throw new AppError('Project deadline cannot be earlier than the start date', 400);
  }

  const status = assertEnum(req.body.status, PROJECT_STATUSES, 'Project status', 'Active');

  const memberIds = new Set([String(req.user._id)]);
  if (Array.isArray(req.body.members)) {
    for (const memberId of req.body.members) {
      const validId = assertObjectId(memberId, 'member ID', { required: false });
      if (validId) memberIds.add(validId);
    }
  }

  const project = await Project.create({
    name,
    key: rawKey,
    description,
    startDate,
    deadline,
    status,
    owner: req.user._id,
    members: Array.from(memberIds),
  });

  const populated = await Project.findById(project._id)
    .populate('owner', 'name email role jobTitle avatarColor')
    .populate('members', 'name email role jobTitle avatarColor');

  res.status(201).json({
    success: true,
    message: 'Project created successfully',
    project: populated,
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found', 404);
  }

  if (req.body.name !== undefined) {
    project.name = assertPlainString(req.body.name, 'Project name', { min: 2, max: 120 });
  }
  if (req.body.key !== undefined) {
    const key = assertPlainString(req.body.key, 'Project key', { min: 2, max: 8 }).toUpperCase();
    if (!/^[A-Z0-9]{2,8}$/.test(key)) {
      throw new AppError('Project key must contain 2 to 8 uppercase letters or numbers', 400);
    }
    project.key = key;
  }
  if (req.body.description !== undefined) {
    project.description = assertPlainString(req.body.description, 'Project description', {
      min: 5,
      max: 2000,
    });
  }
  if (req.body.startDate !== undefined) {
    project.startDate = assertValidDate(req.body.startDate, 'Start date');
  }
  if (req.body.deadline !== undefined) {
    project.deadline = assertValidDate(req.body.deadline, 'Deadline');
  }
  if (project.deadline < project.startDate) {
    throw new AppError('Project deadline cannot be earlier than the start date', 400);
  }
  if (req.body.status !== undefined) {
    project.status = assertEnum(req.body.status, PROJECT_STATUSES, 'Project status');
  }
  if (Array.isArray(req.body.members)) {
    const memberIds = new Set([String(project.owner)]);
    for (const memberId of req.body.members) {
      const validId = assertObjectId(memberId, 'member ID', { required: false });
      if (validId) memberIds.add(validId);
    }
    project.members = Array.from(memberIds);
  }

  await project.save();

  const populated = await Project.findById(project._id)
    .populate('owner', 'name email role jobTitle avatarColor')
    .populate('members', 'name email role jobTitle avatarColor');

  res.status(200).json({
    success: true,
    message: 'Project updated successfully',
    project: populated,
  });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new AppError('Project not found', 404);
  }

  const [taskDocs, bugDocs] = await Promise.all([
    Task.find({ project: project._id }).select('_id'),
    Bug.find({ project: project._id }).select('_id'),
  ]);

  const taskIds = taskDocs.map((t) => t._id);
  const bugIds = bugDocs.map((b) => b._id);

  await Promise.all([
    Comment.deleteMany({ $or: [{ task: { $in: taskIds } }, { bug: { $in: bugIds } }] }),
    Task.deleteMany({ project: project._id }),
    Bug.deleteMany({ project: project._id }),
    Project.deleteOne({ _id: project._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Project and related tasks/bugs deleted successfully',
  });
});
