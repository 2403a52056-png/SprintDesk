import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export const assertPlainString = (value, fieldName, { min = 1, max = 5000, required = true } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw new AppError(`${fieldName} is required`, 400);
    }
    return '';
  }
  if (typeof value !== 'string') {
    throw new AppError(`${fieldName} must be a valid text string`, 400);
  }
  const trimmed = value.trim();
  if (required && trimmed.length < min) {
    throw new AppError(`${fieldName} must be at least ${min} characters`, 400);
  }
  if (trimmed.length > max) {
    throw new AppError(`${fieldName} cannot exceed ${max} characters`, 400);
  }
  return trimmed;
};

export const assertValidEmail = (email) => {
  const clean = assertPlainString(email, 'Email', { min: 5, max: 160, required: true }).toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(clean)) {
    throw new AppError('Please provide a valid email address', 400);
  }
  return clean;
};

export const assertValidPassword = (password) => {
  if (typeof password !== 'string') {
    throw new AppError('Password must be a valid string', 400);
  }
  if (password.length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }
  if (password.length > 128) {
    throw new AppError('Password cannot exceed 128 characters', 400);
  }
  return password;
};

export const assertEnum = (value, allowed, fieldName, defaultValue = undefined) => {
  if (value === undefined || value === null || value === '') {
    if (defaultValue !== undefined) return defaultValue;
    throw new AppError(`${fieldName} is required`, 400);
  }
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new AppError(`${fieldName} must be one of: ${allowed.join(', ')}`, 400);
  }
  return value;
};

export const assertObjectId = (value, fieldName, { required = true } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw new AppError(`${fieldName} is required`, 400);
    }
    return null;
  }
  if (typeof value !== 'string' || !mongoose.Types.ObjectId.isValid(value)) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }
  return value;
};

export const assertValidDate = (value, fieldName, { required = true } = {}) => {
  if (value === undefined || value === null || value === '') {
    if (required) {
      throw new AppError(`${fieldName} is required`, 400);
    }
    return null;
  }
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }
  return date;
};

export const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
