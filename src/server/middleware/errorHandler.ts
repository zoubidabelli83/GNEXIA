import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { DatabaseError } from '../../db/errors.ts';
import { db } from '../../db/index.ts';
import { errorLogs } from '../../db/schema.ts';

function recordErrorLog(req: Request, statusCode: number, code: string, err: unknown): void {
  const message =
    err instanceof Error ? err.message.slice(0, 500) : 'Unexpected non-Error exception';
  const route = (req.originalUrl || req.path || '/unknown').split('?')[0].slice(0, 200);
  void db
    .insert(errorLogs)
    .values({
      route,
      method: (req.method || 'GET').slice(0, 12),
      statusCode,
      code,
      message,
    })
    .catch(() => {
      // Never cascade error logging failures back into the request lifecycle.
    });
}

export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = 'HTTP_ERROR') {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function apiErrorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof HttpError) {
    if (error.status >= 500) {
      recordErrorLog(req, error.status, error.code, error);
    }
    res.status(error.status).json({ error: error.message, code: error.code });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed. Please review the submitted fields.',
      code: 'VALIDATION_ERROR',
      details: error.flatten().fieldErrors,
    });
    return;
  }

  if (error instanceof DatabaseError) {
    recordErrorLog(req, 503, 'DATABASE_ERROR', error);
    res.status(503).json({
      error: error.message,
      code: 'DATABASE_ERROR',
    });
    return;
  }

  console.error('[Server] Unhandled API error:', error);
  recordErrorLog(req, 500, 'INTERNAL_ERROR', error);
  res.status(500).json({
    error: 'An unexpected server error occurred. Please try again later.',
    code: 'INTERNAL_ERROR',
  });
}
