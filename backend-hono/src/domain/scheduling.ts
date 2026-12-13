import { DefaultScheduler, Rating as Grade, State } from 'ts-fsrs';

export type Rating = 'again' | 'hard' | 'good' | 'easy';

/** Plain, storable card state. All times are epoch milliseconds. */
export type SchedulingState = {
  dueAt: number;
  stability: number;
  difficulty: number;
  state: 'new' | 'learning' | 'review' | 'relearning';
  learningStep: number;
  scheduledDays: number;
  lastReviewAt: number | null;
  reps: number;
  lapses: number;
};

/** Stored with every review log, so logs written by a later algorithm can be told apart. */
export const SCHEDULING_ALGORITHM = 'FSRS-6';

// Every option is explicit: the library defaults to FSRS-7, whose cards have a different shape.
// Fuzz stays off so that the same input always yields the same schedule.
const scheduler = await DefaultScheduler({
  version: SCHEDULING_ALGORITHM,
  desiredRetention: 0.9,
  enableFuzz: false,
  enableShortTerm: true,
  learningSteps: ['1m', '10m'],
  relearningSteps: ['10m']
});

// Cards are identified by our own primary key; a fixed value stops the library from generating a random one.
const UNUSED_CARD_ID = 'unused';

const GRADES = {
  again: Grade.Again,
  hard: Grade.Hard,
  good: Grade.Good,
  easy: Grade.Easy
} as const;

const TO_LIBRARY_STATE = {
  new: { state: State.New, scheduleStatus: 'new' },
  learning: { state: State.Learning, scheduleStatus: 'learning' },
  review: { state: State.Review, scheduleStatus: 'review' },
  relearning: { state: State.Relearning, scheduleStatus: 'learning' }
} as const;

const FROM_LIBRARY_STATE = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning'
} as const;

function toLibraryCard(state: SchedulingState) {
  return {
    cardId: UNUSED_CARD_ID,
    dueAt: new Date(state.dueAt),
    stability: state.stability,
    difficulty: state.difficulty,
    ...TO_LIBRARY_STATE[state.state],
    learningStep: state.learningStep,
    scheduledDays: state.scheduledDays,
    lastReviewAt: state.lastReviewAt === null ? null : new Date(state.lastReviewAt),
    reps: state.reps,
    lapses: state.lapses
  };
}

function fromLibraryCard(card: ReturnType<typeof scheduler.newCard>): SchedulingState {
  return {
    dueAt: card.dueAt.getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    state: FROM_LIBRARY_STATE[card.state],
    learningStep: card.learningStep,
    scheduledDays: card.scheduledDays,
    lastReviewAt: card.lastReviewAt?.getTime() ?? null,
    reps: card.reps,
    lapses: card.lapses
  };
}

export function newCardState(now: number): SchedulingState {
  return fromLibraryCard(scheduler.newCard({ now: new Date(now), cardId: UNUSED_CARD_ID }));
}

export function rate(state: SchedulingState, rating: Rating, now: number): SchedulingState {
  const { card } = scheduler.review({
    card: toLibraryCard(state),
    grade: GRADES[rating],
    now: new Date(now)
  });
  return fromLibraryCard(card);
}

export function previewDueAt(state: SchedulingState, now: number): Record<Rating, number> {
  // Results come in grade order. preview() parses the card once, so it is cheaper than four rate() calls.
  const [again, hard, good, easy] = scheduler
    .preview({ card: toLibraryCard(state), now: new Date(now) })
    .map(({ card }) => card.dueAt.getTime());
  return { again, hard, good, easy };
}
