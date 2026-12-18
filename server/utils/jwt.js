import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const TOKEN_COOKIE_NAME = 'sprintdesk_token';

export const signToken = (userId) => {
  return jwt.sign({ id: String(userId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
};

export const verifyToken = (token) => {
  return jwt.verify(token, env.jwtSecret);
};

export const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return cookies;
  }
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const key = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      if (key) {
        try {
          cookies[key] = decodeURIComponent(val);
        } catch {
          cookies[key] = val;
        }
      }
    }
  }
  return cookies;
};

export const setAuthCookie = (req, res, token) => {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    env.nodeEnv === 'production';

  const cookieOptions = {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
    sameSite: isHttps ? 'none' : 'lax',
    secure: Boolean(isHttps),
  };

  if (isHttps) {
    // Partitioned attribute helps third-party iframe previews in modern Chromium
    const serialized = `${TOKEN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${7 * 24 * 60 * 60}; HttpOnly; Secure; SameSite=None; Partitioned`;
    res.setHeader('Set-Cookie', serialized);
  } else {
    res.cookie(TOKEN_COOKIE_NAME, token, cookieOptions);
  }
};

export const clearAuthCookie = (req, res) => {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    env.nodeEnv === 'production';

  if (isHttps) {
    res.setHeader(
      'Set-Cookie',
      `${TOKEN_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  } else {
    res.clearCookie(TOKEN_COOKIE_NAME, { path: '/' });
  }
};
