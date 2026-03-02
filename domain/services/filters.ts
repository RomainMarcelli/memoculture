import type { Knowledge } from "@prisma/client";

export type KnowledgeFilters = {
  search?: string;
  categoryId?: string;
  difficulty?: number;
  startDate?: Date;
  endDate?: Date;
};

export function applyKnowledgeFilters(items: Knowledge[], filters: KnowledgeFilters): Knowledge[] {
  return items.filter((item) => {
    const matchSearch =
      !filters.search ||
      `${item.title} ${item.content} ${item.answer}`.toLowerCase().includes(filters.search.toLowerCase());
    const matchCategory = !filters.categoryId || item.categoryId === filters.categoryId;
    const matchDifficulty = !filters.difficulty || item.difficulty === filters.difficulty;
    const date = item.dateReference?.getTime();
    const matchStart = !filters.startDate || (date ? date >= filters.startDate.getTime() : false);
    const matchEnd = !filters.endDate || (date ? date <= filters.endDate.getTime() : false);

    return matchSearch && matchCategory && matchDifficulty && matchStart && matchEnd;
  });
}
