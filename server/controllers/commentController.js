import { Bug } from '../models/Bug.js';
import { Comment } from '../models/Comment.js';
import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertEnum,
  assertObjectId,
  assertPlainString,
} from '../validators/inputValidators.js';
import { userHasProjectAccess } from './projectController.js';

const verifyTargetAccess = async (targetType, targetId, user) => {
  if (targetType === 'Task') {
    const task = await Task.findById(targetId).populate('project', 'owner members');
    if (!task) throw new AppError('Related task not found', 404);
    const hasAccess =
      userHasProjectAccess(task.project, user) || String(task.assignee) === String(user._id);
    if (!hasAccess) throw new AppError('Access denied for this task', 403);
    return task;
  }

  const bug = await Bug.findById(targetId).populate('project', 'owner members');
  if (!bug) throw new AppError('Related bug not found', 404);
  const hasAccess =
    userHasProjectAccess(bug.project, user) ||
    String(bug.assignee) === String(user._id) ||
    String(bug.reporter) === String(user._id);
  if (!hasAccess) throw new AppError('Access denied for this bug', 403);
  return bug;
};

export const getComments = asyncHandler(async (req, res) => {
  const targetType = assertEnum(req.query.targetType, ['Task', 'Bug'], 'targetType');
  const targetId = assertObjectId(req.query.targetId, 'targetId');

  await verifyTargetAccess(targetType, targetId, req.user);

  const filter = targetType === 'Task' ? { task: targetId } : { bug: targetId };
  const comments = await Comment.find(filter)
    .populate('author', 'name email role avatarColor jobTitle')
    .sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    comments,
  });
});

export const createComment = asyncHandler(async (req, res) => {
  const targetType = assertEnum(req.body.targetType, ['Task', 'Bug'], 'targetType');
  const targetId = assertObjectId(req.body.targetId, 'targetId');
  const text = assertPlainString(req.body.text, 'Comment text', { min: 1, max: 2000 });

  await verifyTargetAccess(targetType, targetId, req.user);

  const comment = await Comment.create({
    text,
    author: req.user._id,
    targetType,
    task: targetType === 'Task' ? targetId : null,
    bug: targetType === 'Bug' ? targetId : null,
  });

  const populated = await Comment.findById(comment._id).populate(
    'author',
    'name email role avatarColor jobTitle'
  );

  res.status(201).json({
    success: true,
    message: 'Comment posted',
    comment: populated,
  });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  if (req.user.role !== 'Admin' && String(comment.author) !== String(req.user._id)) {
    throw new AppError('You can only delete your own comments', 403);
  }

  await Comment.deleteOne({ _id: comment._id });

  res.status(200).json({
    success: true,
    message: 'Comment deleted',
  });
});
