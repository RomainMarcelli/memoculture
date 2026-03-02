export type QuizEvaluation = {
  total: number;
  successes: number;
  ratio: number;
};

export function computeQuizScore(results: boolean[]): QuizEvaluation {
  const total = results.length;
  const successes = results.filter(Boolean).length;
  const ratio = total === 0 ? 0 : Number((successes / total).toFixed(3));
  return { total, successes, ratio };
}
