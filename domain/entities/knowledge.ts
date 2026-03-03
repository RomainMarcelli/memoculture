export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type KnowledgeEntity = {
  id: string;
  title: string;
  content: string;
  answer: string;
  categoryId: string | null;
  subCategory: string | null;
  tags: string[];
  difficulty: Difficulty | null;
  dateReference: Date | null;
  nextReviewDate: Date;
  repetitionLevel: number;
  successRate: number;
};
