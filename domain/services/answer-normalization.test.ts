import { evaluateAnswer, isDailyAnswerCorrect, normalizeAnswer } from "@/domain/services/answer-normalization";

describe("answer-normalization", () => {
  it("normalise accents et caracteres speciaux", () => {
    expect(normalizeAnswer("Ecole 1882 !")).toBe("ecole1882");
  });

  it("compare correctement deux reponses equivalentes", () => {
    expect(isDailyAnswerCorrect({ expected: "Ecole 1882", candidate: "ecole-1882" })).toBe(true);
  });

  it("accepte une reponse partielle pertinente", () => {
    expect(isDailyAnswerCorrect({ expected: "Le poisson", candidate: "du poisson" })).toBe(true);
  });

  it("retourne almost pour une reponse proche mais non exacte", () => {
    const result = evaluateAnswer({ expected: "Moliere", candidate: "Molere" });
    expect(result.outcome).toBe("almost");
    expect(result.isCorrect).toBe(false);
  });

  it("refuse une reponse vide", () => {
    expect(isDailyAnswerCorrect({ expected: "Paris", candidate: "   " })).toBe(false);
  });
});
