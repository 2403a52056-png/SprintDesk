import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { TOKEN_COOKIE_NAME, parseCookies, verifyToken } from '../utils/jwt.js';

export const protect = asyncHandler(async (req, _res, next) => {
  let token = null;
  let authSource = null;

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
    authSource = 'bearer';
  }

  if (!token) {
    const cookies = parseCookies(req.headers.cookie || '');
    if (cookies[TOKEN_COOKIE_NAME]) {
      token = cookies[TOKEN_COOKIE_NAME];
      authSource = 'cookie';
    }
  }

  if (!token) {
    throw new AppError('Authentication required. Please log in to continue.', 401);
  }

  // Enforce CSRF protection on state-changing requests authenticated via cookie
  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (authSource === 'cookie' && mutatingMethods.includes(req.method.toUpperCase())) {
    const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
    const originHeader = req.headers.origin;
    const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
    let originMatchesHost = false;
    if (originHeader && hostHeader) {
      try {
        const parsedOrigin = new URL(originHeader);
        originMatchesHost = parsedOrigin.host === hostHeader;
      } catch {
        originMatchesHost = false;
      }
    }
    if (!hasCustomHeader && !originMatchesHost) {
      throw new AppError('Cross-site request blocked. Include X-Requested-With or Bearer token.', 403);
    }
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new AppError('Invalid or expired authentication token.', 401);
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }

  req.user = user;
  next();
});

export const authorize = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(`Access denied. This action requires ${allowedRoles.join(' or ')} privileges.`, 403)
      );
    }
    next();
  };
};
