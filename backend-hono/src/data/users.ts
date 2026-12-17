import { eq } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Database } from './database';

/**
 * Mirrors the signed-in user into the domain `users` table, so that foreign keys resolve.
 * Runs on every request, so it writes only when the row is missing or out of date.
 */
export async function ensureDomainUser(
  db: Database,
  user: { userId: string; email: string; name: string | null }
) {
  const [existing] = await db
    .select({ email: schema.users.email, nickname: schema.users.nickname })
    .from(schema.users)
    .where(eq(schema.users.userId, user.userId))
    .limit(1);
  if (existing && existing.email === user.email && existing.nickname === user.name) {
    return;
  }

  // Still an upsert: two first requests may both find the row missing.
  await db
    .insert(schema.users)
    .values({
      userId: user.userId,
      email: user.email,
      passwordHash: 'better-auth-session',
      nickname: user.name,
      createdAt: Date.now()
    })
    .onConflictDoUpdate({
      target: schema.users.userId,
      set: { email: user.email, nickname: user.name }
    });
}
