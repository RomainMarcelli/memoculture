import { duplicateSimilarityScore, findBestDuplicateMatch, titleSemanticSimilarity } from "@/lib/duplicate-detection";

describe("duplicate-detection", () => {
  it("detecte un doublon strict", () => {
    const match = findBestDuplicateMatch(
      { title: "Qui a ecrit L Avare ?", answer: "Moliere" },
      [{ id: "k1", title: "Qui a ecrit L Avare ?", answer: "Moliere" }]
    );
    expect(match).not.toBeNull();
    expect(match?.id).toBe("k1");
  });

  it("detecte un doublon semantiquement proche", () => {
    const similarity = titleSemanticSimilarity("Auteur de L Avare", "Qui a ecrit L Avare ?");
    expect(similarity).toBeGreaterThan(0.65);
  });

  it("reste tolerant aux formulations proches avec reponse identique", () => {
    const match = findBestDuplicateMatch(
      { title: "Quel est le plus grand ocean du monde ?", answer: "Pacifique" },
      [{ id: "k2", title: "Quel ocean est le plus grand sur Terre", answer: "Pacifique" }]
    );
    expect(match).not.toBeNull();
    expect(match?.score).toBeGreaterThan(0.78);
  });

  it("evite les faux positifs quand seules quelques lettres se ressemblent", () => {
    const { score } = duplicateSimilarityScore(
      { title: "Capitale de l Italie", answer: "Rome" },
      { id: "k3", title: "Capitale du Canada", answer: "Ottawa" }
    );
    expect(score).toBeLessThan(0.88);

    const match = findBestDuplicateMatch(
      { title: "Capitale de l Italie", answer: "Rome" },
      [{ id: "k3", title: "Capitale du Canada", answer: "Ottawa" }]
    );
    expect(match).toBeNull();
  });
});
