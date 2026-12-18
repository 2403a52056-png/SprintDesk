import { User } from '../models/User.js';
import {
  DEMO_ACCOUNT_DIRECTORY,
  seedRichWorkspace,
} from '../services/demoWorkspaceService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/jwt.js';
import {
  assertPlainString,
  assertValidEmail,
  assertValidPassword,
} from '../validators/inputValidators.js';

const AVATAR_COLORS = ['#4F46E5', '#7C3AED', '#0284C7', '#059669', '#D97706', '#DC2626'];

export const getBootstrapStatus = asyncHandler(async (_req, res) => {
  const userCount = await User.countDocuments();
  const demoEmails = DEMO_ACCOUNT_DIRECTORY.map((d) => d.email);
  const existingDemoUsers =
    userCount > 0
      ? await User.find({ email: { $in: demoEmails } })
          .select('name email role jobTitle avatarColor')
          .sort({ role: 1, name: 1 })
          .lean()
      : DEMO_ACCOUNT_DIRECTORY;

  res.status(200).json({
    success: true,
    hasUsers: userCount > 0,
    demoAccounts: existingDemoUsers,
  });
});

export const bootstrapDemoWorkspace = asyncHandler(async (req, res) => {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    throw new AppError(
      'Workspace is already initialized. Please sign in with your existing account.',
      409
    );
  }

  const password = assertValidPassword(req.body.password);
  await seedRichWorkspace({ demoPassword: password });

  const adminUser = await User.findOne({ email: 'admin@sprintdesk.io' });
  if (!adminUser) {
    throw new AppError('Could not initialize demo Admin account', 500);
  }

  const token = signToken(adminUser._id);
  setAuthCookie(req, res, token);

  res.status(201).json({
    success: true,
    message: 'Demo workspace and 4 team accounts initialized successfully',
    token,
    user: adminUser.toJSON(),
  });
});

export const register = asyncHandler(async (req, res) => {
  const name = assertPlainString(req.body.name, 'Full name', { min: 2, max: 80 });
  const email = assertValidEmail(req.body.email);
  const password = assertValidPassword(req.body.password);
  const jobTitle =
    assertPlainString(req.body.jobTitle, 'Job title', { min: 2, max: 80, required: false }) ||
    'Software Engineer';

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email address already exists', 409);
  }

  // First registered account becomes workspace Admin; subsequent self-registrations join as Developer
  const totalUsers = await User.countDocuments();
  const role = totalUsers === 0 ? 'Admin' : 'Developer';
  const avatarColor = AVATAR_COLORS[totalUsers % AVATAR_COLORS.length];

  const user = await User.create({
    name,
    email,
    password,
    role,
    jobTitle,
    avatarColor,
  });

  const token = signToken(user._id);
  setAuthCookie(req, res, token);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully',
    token,
    user: user.toJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const email = assertValidEmail(req.body.email);
  const password = assertValidPassword(req.body.password);

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken(user._id);
  setAuthCookie(req, res, token);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    token,
    user: user.toJSON(),
  });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(req, res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (req.body.name !== undefined) {
    user.name = assertPlainString(req.body.name, 'Full name', { min: 2, max: 80 });
  }
  if (req.body.jobTitle !== undefined) {
    user.jobTitle =
      assertPlainString(req.body.jobTitle, 'Job title', { min: 2, max: 80, required: false }) ||
      'Software Engineer';
  }
  if (req.body.avatarColor !== undefined) {
    const color = assertPlainString(req.body.avatarColor, 'Avatar color', { min: 4, max: 20 });
    if (/^#[0-9A-Fa-f]{6}$/.test(color)) {
      user.avatarColor = color;
    }
  }

  if (req.body.newPassword) {
    const currentPassword = assertValidPassword(req.body.currentPassword);
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 401);
    }
    user.password = assertValidPassword(req.body.newPassword);
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: user.toJSON(),
  });
});
