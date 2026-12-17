import { randomUUID } from 'node:crypto';
import { eq, inArray, sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import * as schema from '../src/db/schema';
import { newCardState, rate } from '../src/domain/scheduling';
import { createBarrier, interceptD1, startLocalD1 } from './support/d1';

const JSON_HEADERS = { 'content-type': 'application/json' };

type AppOptions = NonNullable<Parameters<typeof createApp>[0]>;
type TestDb = ReturnType<NonNullable<AppOptions['getDb']>>;
type RateBody = { next_due_at: string; updated_fsrs_state: { reps: number } };

describe('database access on D1', () => {
  let d1: Awaited<ReturnType<typeof startLocalD1>>;

  beforeAll(async () => {
    d1 = await startLocalD1();
  }, 30_000);

  afterAll(async () => {
    await d1?.dispose();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await d1.db.run(sql`drop trigger if exists fail_write`);
  });

  // Session cookies are covered elsewhere; here the user is simply given.
  function requestAs(userId: string, db: TestDb = d1.db, name = 'Tester') {
    const session = { user: { id: userId, email: `${userId}@example.com`, name } };
    const auth = { api: { getSession: async () => session } };
    const app = createApp({
      getAuth: () => auth as unknown as ReturnType<NonNullable<AppOptions['getAuth']>>,
      getDb: () => db
    });
    return (path: string, body: unknown, method = 'POST') =>
      app.request(path, { method, headers: JSON_HEADERS, body: JSON.stringify(body) });
  }

  async function createSession(userId: string, deckId: string, cardIds: string[]) {
    const sessionId = randomUUID();
    await d1.db.insert(schema.reviewSessions).values({ sessionId, userId, deckId });
    await d1.db
      .insert(schema.reviewSessionCards)
      .values(cardIds.map((cardId, ord) => ({ sessionId, cardId, ord })));
    return sessionId;
  }

  /** A user with one deck and one session holding two new cards. */
  async function seed(now = Date.now() - 60_000) {
    const userId = randomUUID();
    const deckId = randomUUID();
    const cardIds = [randomUUID(), randomUUID()] as const;
    await d1.db.insert(schema.users).values({ userId, email: `${userId}@example.com`, passwordHash: 'x' });
    await d1.db.insert(schema.decks).values({ deckId, userId, name: 'Travel' });
    await d1.db.insert(schema.cards).values(
      cardIds.map((cardId) => ({
        cardId,
        userId,
        deckId,
        frontText: '谢谢',
        backText: 'Thank you',
        sourceLang: 'zh',
        targetLang: 'en',
        ...newCardState(now),
        createdAt: now,
        updatedAt: now
      }))
    );
    const sessionId = await createSession(userId, deckId, [...cardIds]);
    return { userId, deckId, cardId: cardIds[0], otherCardId: cardIds[1], sessionId };
  }

  const ratePath = (sessionId: string) => `/review/session/${sessionId}/rate`;

  function ratingOf(cardId: string, requestId?: string, value = 'good') {
    return { card_id: cardId, rating_source: 'manual', rating_value: value, request_id: requestId };
  }

  async function readCard(cardId: string) {
    const [card] = await d1.db.select().from(schema.cards).where(eq(schema.cards.cardId, cardId));
    return card!;
  }

  function readLogs(cardId: string) {
    return d1.db
      .select()
      .from(schema.reviewLogs)
      .where(eq(schema.reviewLogs.cardId, cardId))
      .orderBy(schema.reviewLogs.ratedAt);
  }

  it('stores the new card state and one matching log', async () => {
    const { userId, cardId, sessionId } = await seed();
    const before = await readCard(cardId);
    const requestId = randomUUID();

    const response = await requestAs(userId)(ratePath(sessionId), ratingOf(cardId, requestId));
    expect(response.status).toBe(200);

    const [log, ...extraLogs] = await readLogs(cardId);
    expect(extraLogs).toEqual([]);
    const expected = rate(before, 'good', log!.ratedAt);
    expect(await readCard(cardId)).toEqual({ ...before, ...expected, updatedAt: log!.ratedAt });
    expect(log).toMatchObject({
      userId,
      cardId,
      sessionId,
      ratingSource: 'manual',
      finalRating: 'good',
      isNewCard: true,
      requestId
    });
    const { algorithm, ...storedState } = JSON.parse(log!.fsrsSnapshot);
    expect(algorithm).toBe('FSRS-6');
    expect(await response.json()).toEqual({
      next_due_at: storedState.due_at,
      updated_fsrs_state: storedState
    });
  });

  it('marks only the first rating of a card as a new-card rating', async () => {
    const { userId, cardId, sessionId } = await seed();
    const request = requestAs(userId);
    expect((await request(ratePath(sessionId), ratingOf(cardId, randomUUID()))).status).toBe(200);
    expect((await request(ratePath(sessionId), ratingOf(cardId, randomUUID()))).status).toBe(200);
    const flags = (await readLogs(cardId)).map((log) => log.isNewCard).sort();
    expect(flags).toEqual([false, true]);
  });

  it('returns the first result when the same request_id arrives again, even after later ratings', async () => {
    const { userId, cardId, sessionId } = await seed();
    const request = requestAs(userId);
    const requestId = randomUUID();

    const first = await request(ratePath(sessionId), ratingOf(cardId, requestId));
    expect(first.status).toBe(200);
    const firstBody = (await first.json()) as RateBody;

    const repeated = await request(ratePath(sessionId), ratingOf(cardId, requestId));
    expect(repeated.status).toBe(200);
    expect(await repeated.json()).toEqual(firstBody);
    expect(await readLogs(cardId)).toHaveLength(1);
    expect((await readCard(cardId)).reps).toBe(1);

    const second = await request(ratePath(sessionId), ratingOf(cardId, randomUUID(), 'easy'));
    expect(((await second.json()) as RateBody).updated_fsrs_state.reps).toBe(2);

    const late = await request(ratePath(sessionId), ratingOf(cardId, requestId));
    expect(await late.json()).toEqual(firstBody);
    expect(await readLogs(cardId)).toHaveLength(2);
    expect((await readCard(cardId)).reps).toBe(2);
  });

  it('rejects a request_id already used for another card, session or user', async () => {
    const mine = await seed();
    const requestId = randomUUID();
    const request = requestAs(mine.userId);
    expect((await request(ratePath(mine.sessionId), ratingOf(mine.cardId, requestId))).status).toBe(200);

    const otherCard = await request(ratePath(mine.sessionId), ratingOf(mine.otherCardId, requestId));
    expect(otherCard.status).toBe(409);

    const laterSessionId = await createSession(mine.userId, mine.deckId, [mine.cardId]);
    const otherSession = await request(ratePath(laterSessionId), ratingOf(mine.cardId, requestId));
    expect(otherSession.status).toBe(409);

    const theirs = await seed();
    const otherUser = await requestAs(theirs.userId)(
      ratePath(theirs.sessionId),
      ratingOf(theirs.cardId, requestId)
    );
    expect(otherUser.status).toBe(409);

    expect(await readLogs(mine.cardId)).toHaveLength(1);
    expect(await readLogs(mine.otherCardId)).toHaveLength(0);
    expect((await readCard(mine.otherCardId)).reps).toBe(0);
    expect((await readCard(theirs.cardId)).reps).toBe(0);
  });

  it('lets one of two concurrent ratings win, even when both happen in the same millisecond', async () => {
    const now = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(now);
    const { userId, cardId, sessionId } = await seed(now);
    const bothHaveRead = createBarrier(2);
    const db = interceptD1(d1.binding, {
      before: async (statement) => {
        if (statement.startsWith('insert into "review_logs"')) {
          await bothHaveRead();
        }
      }
    });
    const request = requestAs(userId, db);

    const responses = await Promise.all([
      request(ratePath(sessionId), ratingOf(cardId, randomUUID())),
      request(ratePath(sessionId), ratingOf(cardId, randomUUID(), 'again'))
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await readLogs(cardId)).toHaveLength(1);
    expect((await readCard(cardId)).reps).toBe(1);
  });

  it('gives both senders the same result when one request_id arrives twice at once', async () => {
    const { userId, cardId, sessionId } = await seed();
    const bothHaveRead = createBarrier(2);
    const db = interceptD1(d1.binding, {
      before: async (statement) => {
        if (statement.startsWith('insert into "review_logs"')) {
          await bothHaveRead();
        }
      }
    });
    const request = requestAs(userId, db);
    const rating = ratingOf(cardId, randomUUID());

    const responses = await Promise.all([
      request(ratePath(sessionId), rating),
      request(ratePath(sessionId), rating)
    ]);

    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    const [first, second] = await Promise.all(responses.map((response) => response.json()));
    expect(second).toEqual(first);
    expect(await readLogs(cardId)).toHaveLength(1);
    expect((await readCard(cardId)).reps).toBe(1);
  });

  it('rejects a rating when the card was edited after it was read', async () => {
    const { userId, cardId, sessionId } = await seed();
    const db = interceptD1(d1.binding, {
      before: async (statement) => {
        if (statement.startsWith('insert into "review_logs"')) {
          const edit = await requestAs(userId)(`/cards/${cardId}`, { back_text: 'Thanks' }, 'PATCH');
          expect(edit.status).toBe(200);
        }
      }
    });

    const response = await requestAs(userId, db)(ratePath(sessionId), ratingOf(cardId, randomUUID()));
    expect(response.status).toBe(409);
    expect(await readLogs(cardId)).toHaveLength(0);
    expect(await readCard(cardId)).toMatchObject({ reps: 0, backText: 'Thanks' });
  });

  it.each([
    ['log', sql`create trigger fail_write before insert on review_logs begin select raise(abort, 'forced'); end`],
    ['card', sql`create trigger fail_write before update on cards begin select raise(abort, 'forced'); end`]
  ])('writes neither the log nor the card when the %s write fails', async (_name, trigger) => {
    const { userId, cardId, sessionId } = await seed();
    const before = await readCard(cardId);
    await d1.db.run(trigger);
    vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined);

    const response = await requestAs(userId)(ratePath(sessionId), ratingOf(cardId, randomUUID()));
    expect(response.status).toBe(500);
    expect(await readLogs(cardId)).toHaveLength(0);
    expect(await readCard(cardId)).toEqual(before);
  });

  it('still accepts ratings without a request_id, and rejects one that is not a UUID', async () => {
    const { userId, cardId, sessionId } = await seed();
    const request = requestAs(userId);
    expect((await request(ratePath(sessionId), ratingOf(cardId))).status).toBe(200);
    expect((await request(ratePath(sessionId), ratingOf(cardId))).status).toBe(200);
    expect((await readLogs(cardId)).map((log) => log.requestId)).toEqual([null, null]);
    expect((await request(ratePath(sessionId), ratingOf(cardId, 'not-a-uuid'))).status).toBe(422);
  });

  it('answers 409 when two requests create the same deck name at once', async () => {
    const { userId } = await seed();
    const bothHaveChecked = createBarrier(2);
    const db = interceptD1(d1.binding, {
      before: async (statement) => {
        if (statement.startsWith('insert into "decks"')) {
          await bothHaveChecked();
        }
      }
    });
    await d1.db.insert(schema.decks).values({ deckId: randomUUID(), userId, name: 'Default', isDefault: true });

    const request = requestAs(userId, db);
    const responses = await Promise.all([request('/decks', { name: 'Food' }), request('/decks', { name: 'Food' })]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
  });

  it('creates a session with the maximum number of cards in one round trip', async () => {
    const { userId, deckId } = await seed();
    const dueAt = Date.now() - 60_000;
    const extra = (count: number, reps: number) =>
      Array.from({ length: count }, (_, index) => ({
        cardId: randomUUID(),
        userId,
        deckId,
        frontText: `${index}`,
        backText: `${index}`,
        sourceLang: 'zh',
        targetLang: 'en',
        ...(reps === 0 ? {} : { stability: 2, difficulty: 5, state: 'review' as const, lastReviewAt: dueAt }),
        reps,
        dueAt
      }));
    const added = [...extra(110, 3), ...extra(25, 0)];
    for (let start = 0; start < added.length; start += 5) {
      await d1.db.insert(schema.cards).values(added.slice(start, start + 5));
    }

    const writes: string[] = [];
    const db = interceptD1(d1.binding, {
      after: (statement) => {
        if (statement.includes('insert into "review_session')) {
          writes.push(statement);
        }
      }
    });
    const response = await requestAs(userId, db)(`/review/decks/${deckId}/session`, undefined, 'GET');
    expect(response.status).toBe(200);
    const body = (await response.json()) as { session_id: string; cards: Array<{ card_id: string }> };
    expect(body.cards).toHaveLength(120);

    const stored = await d1.db
      .select({ cardId: schema.reviewSessionCards.cardId, ord: schema.reviewSessionCards.ord })
      .from(schema.reviewSessionCards)
      .where(eq(schema.reviewSessionCards.sessionId, body.session_id))
      .orderBy(schema.reviewSessionCards.ord);
    expect(stored).toEqual(body.cards.map((card, ord) => ({ cardId: card.card_id, ord })));
    expect(writes).toHaveLength(1);
  });

  it('creates an empty session when nothing is due', async () => {
    const { userId, deckId, cardId, otherCardId } = await seed();
    await d1.db.delete(schema.cards).where(inArray(schema.cards.cardId, [cardId, otherCardId]));
    const response = await requestAs(userId)(`/review/decks/${deckId}/session`, undefined, 'GET');
    expect(response.status).toBe(200);
    const body = (await response.json()) as { session_id: string; cards: unknown[] };
    expect(body.cards).toEqual([]);
    const sessions = await d1.db
      .select()
      .from(schema.reviewSessions)
      .where(eq(schema.reviewSessions.sessionId, body.session_id));
    expect(sessions).toHaveLength(1);
  });

  it('leaves no session behind when adding its cards fails', async () => {
    const { userId, deckId, sessionId } = await seed();
    await d1.db.run(
      sql`create trigger fail_write before insert on review_session_cards begin select raise(abort, 'forced'); end`
    );
    vi.spyOn(globalThis.console, 'error').mockImplementation(() => undefined);
    const response = await requestAs(userId)(`/review/decks/${deckId}/session`, undefined, 'GET');
    expect(response.status).toBe(500);
    const sessions = await d1.db
      .select({ sessionId: schema.reviewSessions.sessionId })
      .from(schema.reviewSessions)
      .where(eq(schema.reviewSessions.userId, userId));
    expect(sessions).toEqual([{ sessionId }]);
  });

  it('summarises review history without loading the logs', async () => {
    const { userId, cardId, otherCardId, sessionId } = await seed();
    const day = 86_400_000;
    const midnight = Date.UTC(2026, 0, 10);
    const log = (id: string, card: string, finalRating: string, ratedAt: number) => ({
      reviewLogId: `${userId}-${id}`,
      userId,
      cardId: card,
      sessionId,
      ratingSource: 'manual',
      finalRating,
      ratedAt,
      fsrsSnapshot: '{}'
    });
    const logs = [
      // Three UTC days: 9 January until its last millisecond, 10 January from its first, and 5 January.
      log('a', cardId, 'good', midnight - 5 * day),
      log('b', cardId, 'easy', midnight - 1),
      log('c', cardId, 'again', midnight),
      ...Array.from({ length: 30 }, (_, index) => log(`d${index}`, otherCardId, 'hard', midnight + index)),
      // Same time as the next one: the higher log id counts as the latest rating.
      log('y', otherCardId, 'again', midnight + 1000),
      log('z', otherCardId, 'good', midnight + 1000)
    ];
    for (let start = 0; start < logs.length; start += 10) {
      await d1.db.insert(schema.reviewLogs).values(logs.slice(start, start + 10));
    }

    const rowCounts: number[] = [];
    const db = interceptD1(d1.binding, { after: (_statement, rowCount) => rowCounts.push(rowCount) });
    const response = await requestAs(userId, db)('/dashboard/home-summary', undefined, 'GET');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ study_days: 3, mastered_count: 1 });
    expect(Math.max(...rowCounts)).toBeLessThan(5);
  });

  it('writes the mirrored user only when it is missing or has changed', async () => {
    const userId = randomUUID();
    let writes = 0;
    const db = interceptD1(d1.binding, {
      after: (statement) => {
        writes += /^(insert into|update) "users"/.test(statement) ? 1 : 0;
      }
    });
    const readNickname = async () => {
      const [user] = await d1.db.select().from(schema.users).where(eq(schema.users.userId, userId));
      return user?.nickname;
    };

    await requestAs(userId, db)('/decks', undefined, 'GET');
    expect([writes, await readNickname()]).toEqual([1, 'Tester']);
    await requestAs(userId, db)('/decks', undefined, 'GET');
    expect(writes).toBe(1);

    await requestAs(userId, db, 'Renamed')('/decks', undefined, 'GET');
    expect([writes, await readNickname()]).toEqual([2, 'Renamed']);
  });
});
