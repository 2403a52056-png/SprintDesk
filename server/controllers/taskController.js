import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertEnum,
  assertObjectId,
  assertPlainString,
  assertValidDate,
  escapeRegex,
} from '../validators/inputValidators.js';
import { userHasProjectAccess } from './projectController.js';

const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];

const generateTaskKey = async (project) => {
  const existing = await Task.find({ project: project._id }).select('issueKey').lean();
  let maxNum = 100;
  for (const item of existing) {
    const parts = String(item.issueKey).split('-');
    const parsed = Number.parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `${project.key}-${maxNum + 1}`;
};

export const getTasks = asyncHandler(async (req, res) => {
  const query = {};

  if (req.user.role !== 'Admin') {
    const accessibleProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select('_id');
    const accessibleIds = accessibleProjects.map((p) => p._id);
    query.$or = [{ project: { $in: accessibleIds } }, { assignee: req.user._id }];
  }

  if (req.query.project && typeof req.query.project === 'string') {
    const projectId = assertObjectId(req.query.project, 'project filter');
    query.project = projectId;
  }

  if (req.query.status && typeof req.query.status === 'string' && req.query.status !== 'All') {
    query.status = assertEnum(req.query.status, TASK_STATUSES, 'status filter');
  }

  if (req.query.priority && typeof req.query.priority === 'string' && req.query.priority !== 'All') {
    query.priority = assertEnum(req.query.priority, TASK_PRIORITIES, 'priority filter');
  }

  if (req.query.assignee && typeof req.query.assignee === 'string' && req.query.assignee !== 'All') {
    if (req.query.assignee === 'Unassigned') {
      query.assignee = null;
    } else if (req.query.assignee === 'Me') {
      query.assignee = req.user._id;
    } else {
      query.assignee = assertObjectId(req.query.assignee, 'assignee filter');
    }
  }

  if (req.query.overdue === 'true') {
    query.dueDate = { $lt: new Date() };
    query.status = { $ne: 'Completed' };
  }

  if (req.query.search && typeof req.query.search === 'string') {
    const trimmed = req.query.search.trim();
    if (trimmed) {
      const regex = new RegExp(escapeRegex(trimmed), 'i');
      query.$and = [
        ...(query.$and || []),
        { $or: [{ title: regex }, { description: regex }, { issueKey: regex }] },
      ];
    }
  }

  let sortOption = { dueDate: 1 };
  if (req.query.sort === 'dueDate_desc') sortOption = { dueDate: -1 };
  if (req.query.sort === 'newest') sortOption = { createdAt: -1 };

  const tasks = await Task.find(query)
    .populate('project', 'name key status')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email')
    .sort(sortOption);

  res.status(200).json({
    success: true,
    tasks,
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('project', 'name key owner members')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email');

  if (!task) {
    throw new AppError('Task not found', 404);
  }

  if (!userHasProjectAccess(task.project, req.user) && String(task.assignee?._id) !== String(req.user._id)) {
    throw new AppError('You do not have permission to view this task', 403);
  }

  res.status(200).json({
    success: true,
    task,
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const title = assertPlainString(req.body.title, 'Task title', { min: 2, max: 160 });
  const description = assertPlainString(req.body.description, 'Description', {
    min: 0,
    max: 3000,
    required: false,
  });
  const projectId = assertObjectId(req.body.project, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Selected project does not exist', 404);
  }

  let assigneeId = null;
  if (req.body.assignee) {
    assigneeId = assertObjectId(req.body.assignee, 'assignee ID');
    const assigneeUser = await User.findById(assigneeId);
    if (!assigneeUser) {
      throw new AppError('Assigned developer does not exist', 404);
    }
    // Ensure assignee is also added to project members so they can access it
    if (!project.members.some((m) => String(m) === String(assigneeId))) {
      project.members.push(assigneeId);
      await project.save();
    }
  }

  const priority = assertEnum(req.body.priority, TASK_PRIORITIES, 'Priority', 'Medium');
  const status = assertEnum(req.body.status, TASK_STATUSES, 'Status', 'To Do');
  const dueDate = assertValidDate(req.body.dueDate, 'Due date');
  const issueKey = await generateTaskKey(project);

  const task = await Task.create({
    issueKey,
    title,
    description,
    project: project._id,
    assignee: assigneeId,
    reporter: req.user._id,
    priority,
    status,
    dueDate,
  });

  const populated = await Task.findById(task._id)
    .populate('project', 'name key status')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email');

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    task: populated,
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate('project', 'owner members key');
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  if (req.body.title !== undefined) {
    task.title = assertPlainString(req.body.title, 'Task title', { min: 2, max: 160 });
  }
  if (req.body.description !== undefined) {
    task.description = assertPlainString(req.body.description, 'Description', {
      min: 0,
      max: 3000,
      required: false,
    });
  }
  if (req.body.priority !== undefined) {
    task.priority = assertEnum(req.body.priority, TASK_PRIORITIES, 'Priority');
  }
  if (req.body.status !== undefined) {
    task.status = assertEnum(req.body.status, TASK_STATUSES, 'Status');
  }
  if (req.body.dueDate !== undefined) {
    task.dueDate = assertValidDate(req.body.dueDate, 'Due date');
  }
  if (req.body.assignee !== undefined) {
    if (!req.body.assignee) {
      task.assignee = null;
    } else {
      const assigneeId = assertObjectId(req.body.assignee, 'assignee ID');
      const assigneeUser = await User.findById(assigneeId);
      if (!assigneeUser) {
        throw new AppError('Assigned user not found', 404);
      }
      task.assignee = assigneeId;
      const proj = await Project.findById(task.project._id);
      if (proj && !proj.members.some((m) => String(m) === String(assigneeId))) {
        proj.members.push(assigneeId);
        await proj.save();
      }
    }
  }

  await task.save();

  const populated = await Task.findById(task._id)
    .populate('project', 'name key status')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email');

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    task: populated,
  });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate('project', 'owner members');
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  const isAssignedDev = task.assignee && String(task.assignee) === String(req.user._id);
  const isMember = userHasProjectAccess(task.project, req.user);
  if (req.user.role !== 'Admin' && !isAssignedDev && !isMember) {
    throw new AppError('You do not have permission to update this task status', 403);
  }

  const status = assertEnum(req.body.status, TASK_STATUSES, 'Status');
  task.status = status;
  await task.save();

  const populated = await Task.findById(task._id)
    .populate('project', 'name key status')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email');

  res.status(200).json({
    success: true,
    message: `Task moved to ${status}`,
    task: populated,
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new AppError('Task not found', 404);
  }

  await Promise.all([
    Comment.deleteMany({ task: task._id }),
    Task.deleteOne({ _id: task._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
});
