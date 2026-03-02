import { computeSpacedRepetition } from "@/domain/services/spaced-repetition";

describe("computeSpacedRepetition", () => {
  it("augmente le niveau sur une bonne réponse", () => {
    const now = new Date("2026-03-02T10:00:00.000Z");
    const result = computeSpacedRepetition({
      repetitionLevel: 2,
      successRate: 0.5,
      grade: 2,
      now
    });

    expect(result.repetitionLevel).toBe(3);
    expect(result.successRate).toBeGreaterThan(0.5);
    expect(result.intervalDays).toBe(7);
    expect(result.nextReviewDate.toISOString()).toContain("2026-03-09");
  });

  it("réduit le niveau sur une mauvaise réponse", () => {
    const now = new Date("2026-03-02T10:00:00.000Z");
    const result = computeSpacedRepetition({
      repetitionLevel: 3,
      successRate: 0.8,
      grade: 0,
      now
    });

    expect(result.repetitionLevel).toBe(2);
    expect(result.successRate).toBeLessThan(0.8);
    expect(result.intervalDays).toBe(3);
  });
});
