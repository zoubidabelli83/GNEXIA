export class DatabaseError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'DatabaseError';
  }
}

/**
 * Layer 1 error sanitizer: logs the raw database error internally while throwing
 * a safe, generic error that never leaks table names, SQL, or connection details.
 */
export function wrapDatabaseError(context: string, error: unknown): never {
  console.error(`[DB] ${context}:`, error);
  throw new DatabaseError('Database operation failed. Please try again later.', {
    cause: error,
  });
}
