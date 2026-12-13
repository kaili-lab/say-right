import { DefaultScheduler, Rating } from 'ts-fsrs';
import { describe, expect, it } from 'vitest';

describe('ts-fsrs', () => {
  it('schedules a new card into the future after one FSRS-6 review', async () => {
    // Every option is explicit because the library defaults to FSRS-7.
    const scheduler = await DefaultScheduler({
      version: 'FSRS-6',
      desiredRetention: 0.9,
      enableFuzz: false,
      enableShortTerm: true,
      learningSteps: ['1m', '10m'],
      relearningSteps: ['10m']
    });
    const now = new Date('2026-01-01T00:00:00.000Z');

    const { card } = scheduler.review({
      card: scheduler.newCard({ now }),
      grade: Rating.Good,
      now
    });

    // Only FSRS-7 cards carry this field.
    expect(card).not.toHaveProperty('stabilityFast');
    expect(card.reps).toBe(1);
    expect(card.dueAt.getTime()).toBeGreaterThan(now.getTime());
  });
});
