import { randomUUID } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Rating, SchedulingState } from '../domain/scheduling';
import { type Database, isUniqueConstraintError } from './database';

/** The part of the new card state kept with each log. It doubles as the stored answer to the rating request. */
export type RatingSnapshot = {
  algorithm: string;
  due_at: string;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
};

type RatingInput = {
  /** The card as it was when the new state was computed from it. */
  card: typeof schema.cards.$inferSelect;
  sessionId: string;
  requestId: string | null;
  ratingSource: 'manual' | 'ai';
  rating: Rating;
  nextState: SchedulingState;
  snapshot: RatingSnapshot;
  ratedAt: number;
};

/**
 * Writes the review log and the new card state together, or neither.
 * A repeated request_id gets the snapshot of its first arrival. Returns null on a conflict.
 */
export async function recordRating(db: Database, input: RatingInput): Promise<RatingSnapshot | null> {
  const { card, requestId } = input;
  // `reps` grows with every rating; `updated_at` alone misses two writes in the same millisecond.
  const cardIsUnchanged = and(
    eq(schema.cards.cardId, card.cardId),
    eq(schema.cards.reps, card.reps),
    eq(schema.cards.updatedAt, card.updatedAt)
  );

  try {
    // An UPDATE that matches no row does not fail the batch, so the INSERT carries the same condition.
    // It runs first because the UPDATE makes the condition false.
    const [logs] = await db.batch([
      db
        .insert(schema.reviewLogs)
        .select(
          db
            .select({
              reviewLogId: sql<string>`${randomUUID()}`.as('review_log_id'),
              userId: schema.cards.userId,
              cardId: schema.cards.cardId,
              sessionId: sql<string>`${input.sessionId}`.as('session_id'),
              ratingSource: sql<string>`${input.ratingSource}`.as('rating_source'),
              finalRating: sql<string>`${input.rating}`.as('final_rating'),
              isNewCard: sql<boolean>`${schema.cards.reps} = 0`.as('is_new_card'),
              ratedAt: sql<number>`${input.ratedAt}`.as('rated_at'),
              fsrsSnapshot: sql<string>`${JSON.stringify(input.snapshot)}`.as('fsrs_snapshot'),
              requestId: sql<string | null>`${requestId}`.as('request_id')
            })
            .from(schema.cards)
            .where(cardIsUnchanged)
        )
        .returning({ reviewLogId: schema.reviewLogs.reviewLogId }),
      db
        .update(schema.cards)
        .set({ ...input.nextState, updatedAt: input.ratedAt })
        .where(cardIsUnchanged)
        .returning({ cardId: schema.cards.cardId })
    ]);
    if (logs.length > 0) {
      return input.snapshot;
    }
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }
  }

  return requestId === null ? null : findFirstResult(db, { ...input, requestId });
}

async function findFirstResult(
  db: Database,
  { card, sessionId, requestId }: { card: RatingInput['card']; sessionId: string; requestId: string }
): Promise<RatingSnapshot | null> {
  const [log] = await db
    .select({ fsrsSnapshot: schema.reviewLogs.fsrsSnapshot })
    .from(schema.reviewLogs)
    .where(
      and(
        eq(schema.reviewLogs.requestId, requestId),
        eq(schema.reviewLogs.userId, card.userId),
        eq(schema.reviewLogs.sessionId, sessionId),
        eq(schema.reviewLogs.cardId, card.cardId)
      )
    )
    .limit(1);
  return log ? (JSON.parse(log.fsrsSnapshot) as RatingSnapshot) : null;
}
