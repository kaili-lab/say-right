import { and, eq, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Database } from './database';

/**
 * The user's decks, oldest first, with their cards counted as of `now`.
 * Counted on every read: a card becomes due as time passes, without any write that could update a stored count.
 */
export function listDecksWithCounts(db: Database, userId: string, now: number) {
  const { decks, cards } = schema;
  const countWhere = (condition: ReturnType<typeof sql>) =>
    sql<number>`count(case when ${condition} then 1 end)`;

  return db
    .select({
      deckId: decks.deckId,
      name: decks.name,
      isDefault: decks.isDefault,
      newCount: countWhere(sql`${cards.reps} = 0`),
      learningCount: countWhere(sql`${cards.reps} > 0 and ${cards.dueAt} > ${now}`),
      dueCount: countWhere(sql`${cards.reps} > 0 and ${cards.dueAt} <= ${now}`)
    })
    .from(decks)
    .leftJoin(cards, and(eq(cards.userId, decks.userId), eq(cards.deckId, decks.deckId)))
    .where(eq(decks.userId, userId))
    .groupBy(decks.deckId)
    .orderBy(decks.createdAt, decks.deckId);
}
