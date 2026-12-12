import { SrsRating, VocabProgressRecord } from '../types/learning';

const DAY_MS = 24 * 60 * 60 * 1000;

export function calculateNextSrs(
  prev: VocabProgressRecord | undefined,
  wordId: string,
  rating: SrsRating,
  now = Date.now(),
): VocabProgressRecord {
  const qualityMap: Record<SrsRating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qualityMap[rating];

  let repetitions = prev?.repetitions ?? 0;
  let easeFactor = prev?.easeFactor ?? 2.5;
  let intervalDays = prev?.intervalDays ?? 0;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = rating === 'easy' ? 4 : 1;
    } else if (repetitions === 1) {
      intervalDays = rating === 'hard' ? 3 : rating === 'easy' ? 8 : 6;
    } else {
      const multiplier = rating === 'hard' ? 1.2 : rating === 'easy' ? easeFactor * 1.3 : easeFactor;
      intervalDays = Math.max(1, Math.round(intervalDays * multiplier));
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)),
  );

  const status: VocabProgressRecord['status'] =
    repetitions >= 3 && intervalDays >= 10
      ? 'mastered'
      : repetitions >= 1 || rating === 'again'
        ? 'learning'
        : 'new';

  // "Again" schedules in 10 minutes for immediate session re-queue, or 1 day for interval display
  const nextReviewAt = rating === 'again' ? now + 10 * 60 * 1000 : now + intervalDays * DAY_MS;

  return {
    wordId,
    intervalDays,
    easeFactor,
    repetitions,
    status,
    nextReviewAt,
    lastReviewedAt: now,
    ...(prev?.customCard ? { customCard: prev.customCard } : {}),
  };
}

export function previewIntervalLabel(
  prev: VocabProgressRecord | undefined,
  rating: SrsRating,
): string {
  if (rating === 'again') return '10 мин';
  const sim = calculateNextSrs(prev, prev?.wordId || 'preview', rating, 0);
  if (sim.intervalDays === 1) return '1 день';
  if (sim.intervalDays < 5) return `${sim.intervalDays} дня`;
  return `${sim.intervalDays} дн.`;
}
