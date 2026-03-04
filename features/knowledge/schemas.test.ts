import { knowledgeFilterSchema, knowledgeSchema } from "@/features/knowledge/schemas";

describe("knowledge schemas", () => {
  it("valide une creation minimale", () => {
    const parsed = knowledgeSchema.safeParse({
      title: "En quelle annee l'ecole est devenue obligatoire ?",
      answer: "1882",
      tags: []
    });

    expect(parsed.success).toBe(true);
  });

  it("rejette une question trop courte", () => {
    const parsed = knowledgeSchema.safeParse({
      title: "abc",
      answer: "ok",
      tags: []
    });

    expect(parsed.success).toBe(false);
  });

  it("applique les valeurs par defaut des filtres", () => {
    const parsed = knowledgeFilterSchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(10);
    expect(parsed.sortBy).toBe("createdAt");
    expect(parsed.sortOrder).toBe("desc");
  });

  it("accepte le filtre dueNow et le tri nextReviewDate", () => {
    const parsed = knowledgeFilterSchema.parse({
      dueNow: "true",
      sortBy: "nextReviewDate",
      sortOrder: "asc"
    });
    expect(parsed.dueNow).toBe("true");
    expect(parsed.sortBy).toBe("nextReviewDate");
    expect(parsed.sortOrder).toBe("asc");
  });
});
