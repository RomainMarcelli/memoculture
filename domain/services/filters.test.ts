import type { Knowledge } from "@prisma/client";
import { applyKnowledgeFilters } from "@/domain/services/filters";

function mockKnowledge(partial: Partial<Knowledge>): Knowledge {
  return {
    id: "k1",
    title: "Napoleon",
    content: "Bataille de Waterloo",
    answer: "1815",
    categoryId: "c1",
    subCategory: null,
    tags: [],
    difficulty: 3,
    dateReference: new Date("1815-06-18"),
    createdAt: new Date(),
    updatedAt: new Date(),
    nextReviewDate: new Date(),
    repetitionLevel: 0,
    successRate: 0.1,
    userId: "u1",
    ...partial
  };
}

describe("applyKnowledgeFilters", () => {
  const items = [
    mockKnowledge({ id: "1", title: "Napoleon", categoryId: "history", difficulty: 2 }),
    mockKnowledge({ id: "2", title: "Einstein", categoryId: "science", difficulty: 4 }),
    mockKnowledge({ id: "3", title: "Paris", categoryId: "geo", difficulty: 1 })
  ];

  it("filtre par recherche texte", () => {
    const result = applyKnowledgeFilters(items, { search: "einstein" });
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("2");
  });

  it("filtre par catégorie et difficulté", () => {
    const result = applyKnowledgeFilters(items, { categoryId: "history", difficulty: 2 });
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe("1");
  });
});
