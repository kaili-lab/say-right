/**
 * D1 schema: the single source for both the table types and the generated migrations.
 */
import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex
} from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  userId: text('user_id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  nickname: text('nickname'),
  createdAt: integer('created_at').notNull().default(sql`(unixepoch() * 1000)`)
});

export const decks = sqliteTable(
  'decks',
  {
    deckId: text('deck_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
    // The three counts are unused since 2026-12: they went stale as cards became due, so reads count the cards.
    // Do not remove them here. Dropping a column with a CHECK makes Drizzle rebuild `decks`,
    // and on D1 that cascades into cards, sessions and review logs.
    newCount: integer('new_count').notNull().default(0),
    learningCount: integer('learning_count').notNull().default(0),
    dueCount: integer('due_count').notNull().default(0),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch() * 1000)`)
  },
  (table) => ({
    // Case-sensitive: "Travel" and "travel" are different decks.
    uqDecksUserName: uniqueIndex('uq_decks_user_name').on(table.userId, table.name),
    ckDeckNewCountNonNegative: check('ck_decks_new_count_non_negative', sql`${table.newCount} >= 0`),
    ckDeckLearningCountNonNegative: check(
      'ck_decks_learning_count_non_negative',
      sql`${table.learningCount} >= 0`
    ),
    ckDeckDueCountNonNegative: check('ck_decks_due_count_non_negative', sql`${table.dueCount} >= 0`)
  })
);

export const cards = sqliteTable(
  'cards',
  {
    cardId: text('card_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    deckId: text('deck_id')
      .notNull()
      .references(() => decks.deckId, { onDelete: 'cascade' }),
    frontText: text('front_text').notNull(),
    backText: text('back_text').notNull(),
    sourceLang: text('source_lang').notNull(),
    targetLang: text('target_lang').notNull(),
    dueAt: integer('due_at').notNull(),
    stability: real('stability').notNull().default(0),
    difficulty: real('difficulty').notNull().default(0),
    reps: integer('reps').notNull().default(0),
    lapses: integer('lapses').notNull().default(0),
    // No CHECK constraint: adding one makes Drizzle rebuild the table, and that cascades into review_logs.
    state: text('state', { enum: ['new', 'learning', 'review', 'relearning'] })
      .notNull()
      .default('new'),
    learningStep: integer('learning_step').notNull().default(0),
    scheduledDays: integer('scheduled_days').notNull().default(0),
    lastReviewAt: integer('last_review_at'),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch() * 1000)`),
    updatedAt: integer('updated_at').notNull().default(sql`(unixepoch() * 1000)`)
  },
  (table) => ({
    idxCardsUserDeck: index('idx_cards_user_deck').on(table.userId, table.deckId),
    idxCardsDueAt: index('idx_cards_due_at').on(table.dueAt),
    ckCardsRepsNonNegative: check('ck_cards_reps_non_negative', sql`${table.reps} >= 0`),
    ckCardsLapsesNonNegative: check('ck_cards_lapses_non_negative', sql`${table.lapses} >= 0`)
  })
);

export const reviewSessions = sqliteTable(
  'review_sessions',
  {
    sessionId: text('session_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    deckId: text('deck_id')
      .notNull()
      .references(() => decks.deckId, { onDelete: 'cascade' }),
    createdAt: integer('created_at').notNull().default(sql`(unixepoch() * 1000)`)
  },
  (table) => ({
    idxReviewSessionsUserCreated: index('idx_review_sessions_user_created').on(
      table.userId,
      table.createdAt
    )
  })
);

export const reviewSessionCards = sqliteTable(
  'review_session_cards',
  {
    sessionId: text('session_id')
      .notNull()
      .references(() => reviewSessions.sessionId, { onDelete: 'cascade' }),
    cardId: text('card_id')
      .notNull()
      .references(() => cards.cardId, { onDelete: 'cascade' }),
    ord: integer('ord').notNull()
  },
  (table) => ({
    pk: primaryKey({ columns: [table.sessionId, table.cardId] }),
    idxReviewSessionCardsSessionOrd: index('idx_review_session_cards_session_ord').on(
      table.sessionId,
      table.ord
    ),
    ckReviewSessionCardsOrdNonNegative: check(
      'ck_review_session_cards_ord_non_negative',
      sql`${table.ord} >= 0`
    )
  })
);

export const reviewLogs = sqliteTable(
  'review_logs',
  {
    reviewLogId: text('review_log_id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.userId, { onDelete: 'cascade' }),
    cardId: text('card_id')
      .notNull()
      .references(() => cards.cardId, { onDelete: 'cascade' }),
    sessionId: text('session_id')
      .notNull()
      .references(() => reviewSessions.sessionId, { onDelete: 'cascade' }),
    ratingSource: text('rating_source').notNull(),
    finalRating: text('final_rating').notNull(),
    isNewCard: integer('is_new_card', { mode: 'boolean' }).notNull().default(false),
    ratedAt: integer('rated_at').notNull().default(sql`(unixepoch() * 1000)`),
    fsrsSnapshot: text('fsrs_snapshot').notNull(),
    // Generated by the client, so a retried request can be recognised. Null in logs that predate it.
    requestId: text('request_id')
  },
  (table) => ({
    uqReviewLogsRequestId: uniqueIndex('uq_review_logs_request_id').on(table.requestId),
    idxReviewLogsUserRatedAt: index('idx_review_logs_user_rated_at').on(table.userId, table.ratedAt),
    idxReviewLogsSessionRatedAt: index('idx_review_logs_session_rated_at').on(
      table.sessionId,
      table.ratedAt
    ),
    idxReviewLogsCardRatedAt: index('idx_review_logs_card_rated_at').on(table.cardId, table.ratedAt),
    idxReviewLogsUserCardRatedAt: index('idx_review_logs_user_card_rated_at').on(
      table.userId,
      table.cardId,
      table.ratedAt
    ),
    ckReviewLogsRatingSource: check(
      'ck_review_logs_rating_source',
      sql`${table.ratingSource} in ('manual', 'ai')`
    ),
    ckReviewLogsFinalRating: check(
      'ck_review_logs_final_rating',
      sql`${table.finalRating} in ('again', 'hard', 'good', 'easy')`
    )
  })
);

/**
 * Better Auth's own users table, kept separate from the domain `users` table.
 */
export const authUsers = sqliteTable(
  'auth_users',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    email_verified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
    image: text('image'),
    // Better Auth writes Date objects; timestamp_ms lets Drizzle convert them to and from milliseconds.
    created_at: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updated_at: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
  },
  (table) => ({
    uqAuthUsersEmail: uniqueIndex('uq_auth_users_email').on(table.email)
  })
);

export const authSessions = sqliteTable(
  'auth_sessions',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    token: text('token').notNull().unique(),
    expires_at: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    ip_address: text('ip_address'),
    user_agent: text('user_agent'),
    created_at: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updated_at: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
  },
  (table) => ({
    uqAuthSessionsToken: uniqueIndex('uq_auth_sessions_token').on(table.token),
    idxAuthSessionsUserId: index('idx_auth_sessions_user_id').on(table.user_id)
  })
);

export const authAccounts = sqliteTable(
  'auth_accounts',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    account_id: text('account_id').notNull(),
    provider_id: text('provider_id').notNull(),
    access_token: text('access_token'),
    refresh_token: text('refresh_token'),
    id_token: text('id_token'),
    access_token_expires_at: integer('access_token_expires_at', { mode: 'timestamp_ms' }),
    refresh_token_expires_at: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
    scope: text('scope'),
    password: text('password'),
    created_at: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
    updated_at: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
  },
  (table) => ({
    uqAuthAccountsProviderAccount: uniqueIndex('uq_auth_accounts_provider_account').on(
      table.provider_id,
      table.account_id
    ),
    idxAuthAccountsUserId: index('idx_auth_accounts_user_id').on(table.user_id)
  })
);

export const authVerifications = sqliteTable(
  'auth_verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expires_at: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    created_at: integer('created_at', { mode: 'timestamp_ms' }),
    updated_at: integer('updated_at', { mode: 'timestamp_ms' })
  },
  (table) => ({
    idxAuthVerificationsIdentifier: index('idx_auth_verifications_identifier').on(table.identifier),
    idxAuthVerificationsExpiresAt: index('idx_auth_verifications_expires_at').on(table.expires_at)
  })
);
