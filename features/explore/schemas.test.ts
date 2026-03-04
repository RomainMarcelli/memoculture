import { exploreQuerySchema, saveExternalQuestionSchema } from "@/features/explore/schemas";

describe("explore schemas", () => {
  it("valide les parametres de recuperation", () => {
    const parsed = exploreQuerySchema.parse({
      amount: "5",
      difficulty: "easy",
      category: "Sport"
    });

    expect(parsed.amount).toBe(5);
    expect(parsed.difficulty).toBe("easy");
  });

  it("rejette un payload externe incomplet", () => {
    const parsed = saveExternalQuestionSchema.safeParse({
      question: "abc",
      answer: ""
    });

    expect(parsed.success).toBe(false);
  });
});
