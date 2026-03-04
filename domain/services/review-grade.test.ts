import { resolveReviewGrade } from "@/domain/services/review-grade";

describe("review-grade", () => {
  it("donne 2 pour une reponse exacte avec forte confiance", () => {
    expect(resolveReviewGrade({ success: true, outcome: "correct", confidence: "SURE" })).toBe(2);
  });

  it("donne 1 pour une reponse presque correcte", () => {
    expect(resolveReviewGrade({ success: true, outcome: "almost", confidence: "SURE" })).toBe(1);
  });

  it("donne 0 pour je ne sais pas", () => {
    expect(resolveReviewGrade({ success: false, outcome: "idk", confidence: "GUESS" })).toBe(0);
  });
});
