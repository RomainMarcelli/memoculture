import { classifyAnswerError, summarizeErrorTypes } from "@/domain/services/error-analysis";

describe("error-analysis", () => {
  it("classifie l'absence de reponse", () => {
    const result = classifyAnswerError({
      candidateAnswer: "Je ne sais pas",
      expectedAnswer: "Moliere",
      outcome: "idk"
    });
    expect(result.type).toBe("aucune_reponse");
  });

  it("classifie une faute d'orthographe proche", () => {
    const result = classifyAnswerError({
      candidateAnswer: "Molere",
      expectedAnswer: "Moliere",
      outcome: "incorrect"
    });
    expect(result.type).toBe("orthographe");
  });

  it("classifie un oubli partiel", () => {
    const result = classifyAnswerError({
      candidateAnswer: "Le Pacifique",
      expectedAnswer: "Ocean Pacifique",
      outcome: "almost"
    });
    expect(result.type).toBe("oubli_partiel");
  });

  it("produit un resume des erreurs", () => {
    const summary = summarizeErrorTypes([
      { candidateAnswer: "Molere", expectedAnswer: "Moliere", outcome: "incorrect" },
      { candidateAnswer: "Je ne sais pas", expectedAnswer: "1882", outcome: "idk" },
      { candidateAnswer: "Le Pacifique", expectedAnswer: "Ocean Pacifique", outcome: "almost" }
    ]);

    expect(summary.total).toBe(3);
    expect(summary.counts.orthographe).toBe(1);
    expect(summary.counts.aucune_reponse).toBe(1);
    expect(summary.counts.oubli_partiel).toBe(1);
  });
});
