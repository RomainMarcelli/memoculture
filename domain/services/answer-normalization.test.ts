import { isDailyAnswerCorrect, normalizeAnswer } from "@/domain/services/answer-normalization";

describe("answer-normalization", () => {
  it("normalise accents et caracteres speciaux", () => {
    expect(normalizeAnswer("École 1882 !")).toBe("ecole1882");
  });

  it("compare correctement deux reponses equivalentes", () => {
    expect(isDailyAnswerCorrect({ expected: "École 1882", candidate: "ecole-1882" })).toBe(true);
  });

  it("refuse une reponse vide", () => {
    expect(isDailyAnswerCorrect({ expected: "Paris", candidate: "   " })).toBe(false);
  });
});
