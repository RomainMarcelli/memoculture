import { badgesToGrant } from "@/domain/services/badges";

describe("badgesToGrant", () => {
  it("retourne les badges eligibles", () => {
    const result = badgesToGrant({
      totalKnowledges: 120,
      streak: 31,
      hasReviewedOnce: true,
      existingCodes: []
    });

    expect(result).toEqual(["FIRST_REVIEW", "STREAK_7", "STREAK_30", "KNOWLEDGE_100"]);
  });

  it("filtre les badges deja obtenus", () => {
    const result = badgesToGrant({
      totalKnowledges: 120,
      streak: 31,
      hasReviewedOnce: true,
      existingCodes: ["FIRST_REVIEW", "STREAK_7"]
    });

    expect(result).toEqual(["STREAK_30", "KNOWLEDGE_100"]);
  });
});
