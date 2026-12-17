import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from '../db/schema';

export type Database = DrizzleD1Database<typeof schema>;

/** Drizzle wraps the driver error of a single statement, but not of a batch, so the whole cause chain is checked. */
export function isUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  return /unique constraint failed/i.test(error.message) || isUniqueConstraintError(error.cause);
}
