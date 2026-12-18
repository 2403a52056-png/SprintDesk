import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

// Generate a process-local random secret if JWT_SECRET is not set in environment
const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || runtimeFallbackSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: (process.env.CLIENT_URL || '').trim(),
  appUrl: (process.env.APP_URL || '').trim(),
  demoPassword: (process.env.DEMO_PASSWORD || '').trim(),
};
