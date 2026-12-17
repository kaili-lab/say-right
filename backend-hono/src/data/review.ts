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

// D1 accepts at most 100 bound parameters per statement, and a session card takes three.
// LibSQL has no such limit, so only the tests on D1 notice when this is exceeded.
const SESSION_CARDS_PER_INSERT = Math.floor(100 / 3);

/** Creates a review session together with its cards, in the given order, or creates nothing. */
export async function createReviewSession(
  db: Database,
  session: typeof schema.reviewSessions.$inferInsert,
  cardIds: string[]
) {
  const rows = cardIds.map((cardId, ord) => ({ sessionId: session.sessionId, cardId, ord }));
  const cardInserts = [];
  for (let start = 0; start < rows.length; start += SESSION_CARDS_PER_INSERT) {
    cardInserts.push(
      db.insert(schema.reviewSessionCards).values(rows.slice(start, start + SESSION_CARDS_PER_INSERT))
    );
  }
  await db.batch([db.insert(schema.reviewSessions).values(session), ...cardInserts]);
}

/** Days (UTC) with at least one review, and cards whose latest rating is good or easy. */
export async function getStudyStats(db: Database, userId: string) {
  const { reviewLogs } = schema;
  const logs = db
    .select({
      // The divisor is written into the SQL: a bound number may arrive as a float and would not truncate.
      day: sql<number>`${reviewLogs.ratedAt} / 86400000`.as('day'),
      finalRating: reviewLogs.finalRating,
      recency: sql<number>`row_number() over (
        partition by ${reviewLogs.cardId}
        order by ${reviewLogs.ratedAt} desc, ${reviewLogs.reviewLogId} desc
      )`.as('recency')
    })
    .from(reviewLogs)
    .where(eq(reviewLogs.userId, userId))
    .as('logs');

  const [stats] = await db
    .select({
      studyDays: sql<number>`count(distinct ${logs.day})`,
      masteredCount: sql<number>`count(case when ${logs.recency} = 1 and ${logs.finalRating} in ('good', 'easy') then 1 end)`
    })
    .from(logs);
  return stats ?? { studyDays: 0, masteredCount: 0 };
}
