import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export const validateObjectId = (paramName = 'id') => {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName} identifier format`, 400));
    }
    next();
  };
};
