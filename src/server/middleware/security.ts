import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { serverEnv } from '../config/env.ts';
import type { AuthRequest } from './auth.ts';

function normalizeOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('MY_')) return null;
  try {
    return new URL(trimmed).origin;
  } catch {
    return null;
  }
}

function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();

  const configuredAppOrigin = normalizeOrigin(serverEnv.appUrl);
  if (configuredAppOrigin) {
    allowed.add(configuredAppOrigin);
  }

  const extraOrigins = (process.env['ALLOWED_ORIGINS'] ?? '').split(',');
  for (const entry of extraOrigins) {
    const parsed = normalizeOrigin(entry);
    if (parsed) allowed.add(parsed);
  }

  if (serverEnv.nodeEnv !== 'production') {
    const port = Number.isFinite(serverEnv.port) && serverEnv.port > 0 ? serverEnv.port : 3000;
    allowed.add(`http://localhost:${port}`);
    allowed.add(`http://127.0.0.1:${port}`);
  }

  return allowed;
}

function isSameRequestOrigin(origin: string, req: Request): boolean {
  try {
    const originUrl = new URL(origin);
    const forwardedHost = req.headers['x-forwarded-host'];
    const rawHost = Array.isArray(forwardedHost)
      ? forwardedHost[0]
      : (forwardedHost ?? req.headers.host);
    if (!rawHost) return false;
    const host = rawHost.split(',')[0].trim();
    return originUrl.host === host;
  } catch {
    return false;
  }
}

/**
 * Helmet security headers configured to preserve AI Studio iframe embedding
 * and Firebase Google Sign-In popups.
 */
export function createHelmetMiddleware() {
  const isProd = serverEnv.nodeEnv === 'production';

  return helmet({
    // Keep iframe embedding compatible with preview hosts.
    frameguard: false,
    // Avoid blocking external fonts, scholarly PDFs, or Google assets.
    crossOriginEmbedderPolicy: false,
    // Allow Firebase Google Sign-In popup communication.
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // Enable strict CSP in production; keep Vite dev inline HMR preamble functional in dev.
    contentSecurityPolicy: isProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
              "'self'",
              'https://apis.google.com',
              'https://www.gstatic.com',
              'https://*.firebaseapp.com',
            ],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
            imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
            connectSrc: [
              "'self'",
              'https://*.googleapis.com',
              'https://identitytoolkit.googleapis.com',
              'https://securetoken.googleapis.com',
              'https://*.firebaseapp.com',
              'https://*.firebaseio.com',
            ],
            frameSrc: [
              "'self'",
              'https://*.firebaseapp.com',
              'https://accounts.google.com',
            ],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
          },
        }
      : false,
  });
}

/**
 * Restrictive CORS middleware with explicit origin allowlisting and same-origin host matching.
 * Never emits wildcard Access-Control-Allow-Origin headers on authenticated endpoints.
 */
export function createCorsMiddleware() {
  const allowedOrigins = getAllowedOrigins();

  return (req: Request, res: Response, next: NextFunction): void => {
    const originHeader = req.headers.origin;
    if (!originHeader || typeof originHeader !== 'string') {
      next();
      return;
    }

    const origin = normalizeOrigin(originHeader);
    const isAllowed =
      origin !== null && (allowedOrigins.has(origin) || isSameRequestOrigin(origin, req));

    if (!isAllowed) {
      if (req.path.startsWith('/api') || req.originalUrl.startsWith('/api')) {
        res.status(403).json({
          error: 'Origin not permitted by CORS policy.',
          code: 'CORS_ORIGIN_DENIED',
        });
        return;
      }
      next();
      return;
    }

    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, X-Requested-With',
    );
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  };
}

/**
 * Per-user (or per-IP fallback) rate limiter for authenticated Semantic Scholar queries.
 */
export const semanticScholarRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const uid = (req as AuthRequest).user?.uid;
    if (uid) return `uid:${uid}`;
    return ipKeyGenerator(req.ip ?? 'unknown');
  },
  message: {
    error: 'Too many Semantic Scholar search requests. Please wait a minute and try again.',
    code: 'RATE_LIMITED',
  },
});

/**
 * Rate limiter for public endpoints (contact, inquiries, open scholarly search).
 */
export const publicApiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please wait a moment and try again.',
    code: 'RATE_LIMITED',
  },
});

/**
 * Baseline rate limiter across /api/* excluding lightweight /api/health checks.
 */
export const generalApiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.path === '/health/',
  message: {
    error: 'API rate limit exceeded. Please try again shortly.',
    code: 'RATE_LIMITED',
  },
});
