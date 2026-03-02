import { computeQuizScore } from "@/domain/services/score";

describe("computeQuizScore", () => {
  it("calcule un score exact", () => {
    const result = computeQuizScore([true, false, true, true]);
    expect(result.total).toBe(4);
    expect(result.successes).toBe(3);
    expect(result.ratio).toBe(0.75);
  });

  it("retourne 0 si aucune question", () => {
    const result = computeQuizScore([]);
    expect(result.total).toBe(0);
    expect(result.successes).toBe(0);
    expect(result.ratio).toBe(0);
  });
});
