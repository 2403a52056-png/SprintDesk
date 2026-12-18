import { Bug } from '../models/Bug.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertEnum,
  assertPlainString,
  assertValidEmail,
  assertValidPassword,
} from '../validators/inputValidators.js';

const AVATAR_COLORS = ['#4F46E5', '#7C3AED', '#0284C7', '#059669', '#D97706', '#DC2626'];

export const getUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ role: 1, name: 1 }).lean();

  const [taskCounts, bugCounts] = await Promise.all([
    Task.aggregate([
      { $match: { assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
        },
      },
    ]),
    Bug.aggregate([
      { $match: { assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          assignedBugs: { $sum: 1 },
        },
      },
    ]),
  ]);

  const taskMap = new Map(taskCounts.map((item) => [String(item._id), item]));
  const bugMap = new Map(bugCounts.map((item) => [String(item._id), item]));

  const enrichedUsers = users.map((u) => {
    const id = String(u._id);
    const t = taskMap.get(id) || { totalTasks: 0, completedTasks: 0 };
    const b = bugMap.get(id) || { assignedBugs: 0 };
    return {
      ...u,
      stats: {
        totalTasks: t.totalTasks,
        completedTasks: t.completedTasks,
        assignedBugs: b.assignedBugs,
      },
    };
  });

  res.status(200).json({
    success: true,
    users: enrichedUsers,
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const name = assertPlainString(req.body.name, 'Full name', { min: 2, max: 80 });
  const email = assertValidEmail(req.body.email);
  const password = assertValidPassword(req.body.password);
  const role = assertEnum(req.body.role, ['Admin', 'Developer'], 'Role', 'Developer');
  const jobTitle =
    assertPlainString(req.body.jobTitle, 'Job title', { min: 2, max: 80, required: false }) ||
    (role === 'Admin' ? 'Engineering Lead' : 'Software Developer');

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('A team member with this email already exists', 409);
  }

  const count = await User.countDocuments();
  const user = await User.create({
    name,
    email,
    password,
    role,
    jobTitle,
    avatarColor: AVATAR_COLORS[count % AVATAR_COLORS.length],
  });

  res.status(201).json({
    success: true,
    message: `${role} account created for ${user.name}`,
    user: user.toJSON(),
  });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);
  if (!user) {
    throw new AppError('Team member not found', 404);
  }

  if (req.body.role !== undefined) {
    const newRole = assertEnum(req.body.role, ['Admin', 'Developer'], 'Role');
    if (user.role === 'Admin' && newRole === 'Developer') {
      const adminCount = await User.countDocuments({ role: 'Admin' });
      if (adminCount <= 1) {
        throw new AppError('Cannot demote the only remaining Admin in the workspace', 400);
      }
    }
    user.role = newRole;
  }

  if (req.body.jobTitle !== undefined) {
    user.jobTitle = assertPlainString(req.body.jobTitle, 'Job title', { min: 2, max: 80 });
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Team member updated successfully',
    user: user.toJSON(),
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (String(req.user._id) === String(id)) {
    throw new AppError('You cannot delete your own active account', 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('Team member not found', 404);
  }

  if (user.role === 'Admin') {
    const adminCount = await User.countDocuments({ role: 'Admin' });
    if (adminCount <= 1) {
      throw new AppError('Cannot delete the only remaining Admin', 400);
    }
  }

  await Promise.all([
    Task.updateMany({ assignee: user._id }, { $set: { assignee: null } }),
    Bug.updateMany({ assignee: user._id }, { $set: { assignee: null } }),
    Project.updateMany({ members: user._id }, { $pull: { members: user._id } }),
    User.deleteOne({ _id: user._id }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Team member removed successfully',
  });
});
