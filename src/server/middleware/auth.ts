import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../../lib/firebase-admin.ts';
import { getUserByUid } from '../../db/repositories/userRepository.ts';
import type { UserRole } from '../../types/index.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  userRole?: UserRole;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized: Missing authentication token.',
      code: 'AUTH_MISSING',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({
      error: 'Unauthorized: Empty authentication token.',
      code: 'AUTH_EMPTY',
    });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await getUserByUid(decoded.uid);
    if (dbUser && dbUser.accountStatus === 'suspended') {
      res.status(403).json({
        error: 'Account suspended. Please contact your GNEXIA administrator.',
        code: 'ACCOUNT_SUSPENDED',
      });
      return;
    }
    req.user = decoded;
    if (dbUser) {
      req.userRole = dbUser.role;
    }
    next();
  } catch (error) {
    console.error('[Auth] ID token verification failed:', error);
    res.status(401).json({
      error: 'Unauthorized: Invalid or expired token.',
      code: 'AUTH_INVALID',
    });
  }
};

/**
 * Role-based access control middleware reading authoritative roles from PostgreSQL
 * (never trusting client-submitted role headers or body fields).
 */
export function requireRole(allowedRoles: UserRole[]) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        error: 'Unauthorized: Authentication required.',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    try {
      const dbUser = await getUserByUid(req.user.uid);
      if (!dbUser || !allowedRoles.includes(dbUser.role)) {
        res.status(403).json({
          error: 'Forbidden: You do not have permission to access this resource.',
          code: 'FORBIDDEN_ROLE',
        });
        return;
      }
      req.userRole = dbUser.role;
      next();
    } catch (error) {
      next(error);
    }
  };
}
