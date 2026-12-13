import { DefaultScheduler, Rating as LibraryRating } from 'ts-fsrs';
import { describe, expect, it } from 'vitest';
import {
  newCardState,
  previewDueAt,
  rate,
  type Rating,
  type SchedulingState
} from '../src/domain/scheduling';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
// Midday UTC: the library counts elapsed time in UTC calendar days, so minute-level steps must not cross midnight.
const START = Date.parse('2026-01-01T12:00:00.000Z');
const RATINGS: Rating[] = ['again', 'hard', 'good', 'easy'];

function rateWhenDue(ratings: Rating[]): SchedulingState {
  let state = newCardState(START);
  for (const rating of ratings) {
    state = rate(state, rating, state.dueAt);
  }
  return state;
}

describe('scheduling', () => {
  it('starts a new card that is due immediately and has no history', () => {
    expect(newCardState(START)).toEqual({
      dueAt: START,
      stability: 0,
      difficulty: 0,
      state: 'new',
      learningStep: 0,
      scheduledDays: 0,
      lastReviewAt: null,
      reps: 0,
      lapses: 0
    });
  });

  it('schedules a new card in minutes for again/hard/good and in days for easy', () => {
    expect(previewDueAt(newCardState(START), START)).toEqual({
      again: START + MINUTE,
      hard: START + 5.5 * MINUTE,
      good: START + 10 * MINUTE,
      easy: START + 8 * DAY
    });
  });

  it('grows the interval each time a card is recalled on its due date', () => {
    const intervals = [['good'], ['good', 'good'], ['good', 'good', 'good']].map((ratings) => {
      const state = rateWhenDue(ratings as Rating[]);
      return state.dueAt - (state.lastReviewAt ?? 0);
    });

    expect(intervals).toEqual([10 * MINUTE, 2 * DAY, 11 * DAY]);
  });

  it('gives different intervals for the same rating when the histories differ', () => {
    const steady = rateWhenDue(['good', 'good', 'good']);
    const struggling = rateWhenDue(['again', 'hard', 'good', 'good']);
    expect(steady.state).toBe('review');
    expect(struggling.state).toBe('review');

    const now = Math.max(steady.dueAt, struggling.dueAt);
    expect(rate(steady, 'good', now).dueAt).not.toBe(rate(struggling, 'good', now).dueAt);
  });

  it('orders review intervals easy >= good >= hard, and counts a lapse on again', () => {
    const state = rateWhenDue(['good', 'good', 'good']);
    const dueAt = previewDueAt(state, state.dueAt);
    expect(dueAt.easy).toBeGreaterThanOrEqual(dueAt.good);
    expect(dueAt.good).toBeGreaterThanOrEqual(dueAt.hard);

    const lapsed = rate(state, 'again', state.dueAt);
    expect(lapsed.lapses).toBe(state.lapses + 1);
    expect(lapsed.state).toBe('relearning');
    expect(lapsed.dueAt).toBe(state.dueAt + 10 * MINUTE);
  });

  it('previews exactly what rating the card would produce, without changing the input', () => {
    const state = Object.freeze(rateWhenDue(['good', 'good', 'again']));
    const preview = previewDueAt(state, state.dueAt);

    for (const rating of RATINGS) {
      expect(preview[rating]).toBe(rate(state, rating, state.dueAt).dueAt);
    }
  });

  it('matches the reference scheduler step by step through all four card states', async () => {
    const reference = await DefaultScheduler({
      version: 'FSRS-6',
      desiredRetention: 0.9,
      enableFuzz: false,
      enableShortTerm: true,
      learningSteps: ['1m', '10m'],
      relearningSteps: ['10m']
    });
    const grades = {
      again: LibraryRating.Again,
      hard: LibraryRating.Hard,
      good: LibraryRating.Good,
      easy: LibraryRating.Easy
    } as const;
    const history: Array<[Rating, number]> = [
      ['again', 0],
      ['good', MINUTE],
      ['good', 10 * MINUTE],
      ['easy', 3 * DAY],
      ['again', 30 * DAY],
      ['hard', 10 * MINUTE],
      ['good', 15 * MINUTE],
      ['good', DAY]
    ];

    let now = START;
    let state = newCardState(now);
    let card = reference.newCard({ now: new Date(now), cardId: 'reference' });
    const seenStates = new Set<string>([state.state]);

    for (const [rating, elapsed] of history) {
      now += elapsed;
      state = rate(state, rating, now);
      card = reference.review({ card, grade: grades[rating], now: new Date(now) }).card;
      seenStates.add(state.state);

      expect(state).toEqual({
        dueAt: card.dueAt.getTime(),
        stability: card.stability,
        difficulty: card.difficulty,
        state: (['new', 'learning', 'review', 'relearning'] as const)[card.state],
        learningStep: card.learningStep,
        scheduledDays: card.scheduledDays,
        lastReviewAt: card.lastReviewAt?.getTime() ?? null,
        reps: card.reps,
        lapses: card.lapses
      });
    }

    expect([...seenStates].sort()).toEqual(['learning', 'new', 'relearning', 'review']);
  });
});
