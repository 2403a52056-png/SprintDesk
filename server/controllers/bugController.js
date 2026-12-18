import { Bug } from '../models/Bug.js';
import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertEnum,
  assertObjectId,
  assertPlainString,
  escapeRegex,
} from '../validators/inputValidators.js';
import { userHasProjectAccess } from './projectController.js';

const BUG_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const BUG_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const generateBugKey = async () => {
  const existing = await Bug.find().select('issueKey').lean();
  let maxNum = 100;
  for (const item of existing) {
    const parts = String(item.issueKey).split('-');
    const parsed = Number.parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `BUG-${maxNum + 1}`;
};

export const getBugs = asyncHandler(async (req, res) => {
  const query = {};

  if (req.user.role !== 'Admin') {
    const accessibleProjects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    }).select('_id');
    const accessibleIds = accessibleProjects.map((p) => p._id);
    query.$or = [
      { project: { $in: accessibleIds } },
      { assignee: req.user._id },
      { reporter: req.user._id },
    ];
  }

  if (req.query.project && typeof req.query.project === 'string') {
    query.project = assertObjectId(req.query.project, 'project filter');
  }
  if (req.query.severity && typeof req.query.severity === 'string' && req.query.severity !== 'All') {
    query.severity = assertEnum(req.query.severity, BUG_SEVERITIES, 'severity filter');
  }
  if (req.query.status && typeof req.query.status === 'string' && req.query.status !== 'All') {
    query.status = assertEnum(req.query.status, BUG_STATUSES, 'status filter');
  }
  if (req.query.assignee && typeof req.query.assignee === 'string' && req.query.assignee !== 'All') {
    if (req.query.assignee === 'Unassigned') {
      query.assignee = null;
    } else {
      query.assignee = assertObjectId(req.query.assignee, 'assignee filter');
    }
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

  const bugs = await Bug.find(query)
    .populate('project', 'name key')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email role')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    bugs,
  });
});

export const getBugById = asyncHandler(async (req, res) => {
  const bug = await Bug.findById(req.params.id)
    .populate('project', 'name key owner members')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email role');

  if (!bug) {
    throw new AppError('Bug report not found', 404);
  }

  if (
    !userHasProjectAccess(bug.project, req.user) &&
    String(bug.assignee?._id) !== String(req.user._id) &&
    String(bug.reporter?._id) !== String(req.user._id)
  ) {
    throw new AppError('You do not have permission to view this bug report', 403);
  }

  res.status(200).json({
    success: true,
    bug,
  });
});

export const createBug = asyncHandler(async (req, res) => {
  const title = assertPlainString(req.body.title, 'Bug title', { min: 2, max: 160 });
  const description = assertPlainString(req.body.description, 'Bug description', {
    min: 5,
    max: 3000,
  });
  const stepsToReproduce = assertPlainString(req.body.stepsToReproduce, 'Steps to reproduce', {
    min: 0,
    max: 2000,
    required: false,
  });

  const projectId = assertObjectId(req.body.project, 'project ID');
  const project = await Project.findById(projectId);
  if (!project) {
    throw new AppError('Selected project does not exist', 404);
  }
  if (!userHasProjectAccess(project, req.user)) {
    throw new AppError('You can only report bugs for projects you belong to', 403);
  }

  let assigneeId = null;
  if (req.body.assignee) {
    if (req.user.role !== 'Admin') {
      throw new AppError('Only Admins can assign bugs directly during creation', 403);
    }
    assigneeId = assertObjectId(req.body.assignee, 'assignee ID');
    const assigneeUser = await User.findById(assigneeId);
    if (!assigneeUser) {
      throw new AppError('Assigned developer not found', 404);
    }
  }

  const severity = assertEnum(req.body.severity, BUG_SEVERITIES, 'Severity', 'Medium');
  const status = assertEnum(req.body.status, BUG_STATUSES, 'Status', 'Open');
  const issueKey = await generateBugKey();

  const bug = await Bug.create({
    issueKey,
    title,
    description,
    stepsToReproduce,
    project: project._id,
    assignee: assigneeId,
    reporter: req.user._id,
    severity,
    status,
    resolvedAt: status === 'Resolved' || status === 'Closed' ? new Date() : null,
  });

  const populated = await Bug.findById(bug._id)
    .populate('project', 'name key')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email role');

  res.status(201).json({
    success: true,
    message: 'Bug reported successfully',
    bug: populated,
  });
});

export const updateBug = asyncHandler(async (req, res) => {
  const bug = await Bug.findById(req.params.id).populate('project', 'owner members');
  if (!bug) {
    throw new AppError('Bug report not found', 404);
  }

  const isAdmin = req.user.role === 'Admin';
  const isAssignedDev = bug.assignee && String(bug.assignee) === String(req.user._id);
  const isMember = userHasProjectAccess(bug.project, req.user);

  if (!isAdmin && !isAssignedDev && !isMember) {
    throw new AppError('You do not have permission to update this bug', 403);
  }

  if (req.body.status !== undefined) {
    const nextStatus = assertEnum(req.body.status, BUG_STATUSES, 'Status');
    bug.status = nextStatus;
    if (nextStatus === 'Resolved' || nextStatus === 'Closed') {
      if (!bug.resolvedAt) bug.resolvedAt = new Date();
    } else {
      bug.resolvedAt = null;
    }
  }

  if (req.body.stepsToReproduce !== undefined) {
    bug.stepsToReproduce = assertPlainString(req.body.stepsToReproduce, 'Steps to reproduce', {
      min: 0,
      max: 2000,
      required: false,
    });
  }

  if (isAdmin) {
    if (req.body.title !== undefined) {
      bug.title = assertPlainString(req.body.title, 'Bug title', { min: 2, max: 160 });
    }
    if (req.body.description !== undefined) {
      bug.description = assertPlainString(req.body.description, 'Bug description', {
        min: 5,
        max: 3000,
      });
    }
    if (req.body.severity !== undefined) {
      bug.severity = assertEnum(req.body.severity, BUG_SEVERITIES, 'Severity');
    }
    if (req.body.assignee !== undefined) {
      if (!req.body.assignee) {
        bug.assignee = null;
      } else {
        const assigneeId = assertObjectId(req.body.assignee, 'assignee ID');
        const assigneeUser = await User.findById(assigneeId);
        if (!assigneeUser) {
          throw new AppError('Assigned developer not found', 404);
        }
        bug.assignee = assigneeId;
      }
    }
  }

  await bug.save();

  const populated = await Bug.findById(bug._id)
    .populate('project', 'name key')
    .populate('assignee', 'name email role avatarColor jobTitle')
    .populate('reporter', 'name email role');

  res.status(200).json({
    success: true,
    message: 'Bug updated successfully',
    bug: populated,
  });
});

export const deleteBug = asyncHandler(async (req, res) => {
  const bug = await Bug.findById(req.params.id);
  if (!bug) {
    throw new AppError('Bug report not found', 404);
  }

  await Promise.all([
    Comment.deleteMany({ bug: bug._id }),
    Bug.deleteOne({ _id: bug._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Bug report deleted successfully',
  });
});
