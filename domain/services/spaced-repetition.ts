export type ReviewGrade = 0 | 1 | 2;

export type SpacedInput = {
  repetitionLevel: number;
  successRate: number;
  grade: ReviewGrade;
  now?: Date;
};

export type SpacedOutput = {
  repetitionLevel: number;
  successRate: number;
  nextReviewDate: Date;
  intervalDays: number;
};

// Algorithme volontairement simple, stable et testable pour le produit.
export function computeSpacedRepetition(input: SpacedInput): SpacedOutput {
  const now = input.now ?? new Date();
  const previousRate = Math.max(0, Math.min(1, input.successRate));

  const weight = input.grade === 2 ? 1 : input.grade === 1 ? 0.5 : 0;
  const successRate = Number(((previousRate * 4 + weight) / 5).toFixed(3));

  const repetitionLevel =
    input.grade === 2
      ? input.repetitionLevel + 1
      : input.grade === 1
        ? Math.max(0, input.repetitionLevel)
        : Math.max(0, input.repetitionLevel - 1);

  const base = [1, 2, 4, 7, 12, 20, 35];
  const levelIndex = Math.min(repetitionLevel, base.length - 1);
  const penalty = input.grade === 0 ? 1 : 0;
  const intervalDays = Math.max(1, base[levelIndex] - penalty);

  const nextReviewDate = new Date(now);
  nextReviewDate.setDate(nextReviewDate.getDate() + intervalDays);

  return { repetitionLevel, successRate, nextReviewDate, intervalDays };
}
