export const ANSWER_CONFIDENCE = ["SURE", "MEDIUM", "GUESS"] as const;
export type AnswerConfidence = (typeof ANSWER_CONFIDENCE)[number];

export const ANSWER_OUTCOME = ["correct", "almost", "incorrect", "idk"] as const;
export type AnswerOutcome = (typeof ANSWER_OUTCOME)[number];

export type ReviewGradeInput = {
  success: boolean;
  confidence?: AnswerConfidence;
  outcome?: AnswerOutcome;
};

export function resolveReviewGrade(input: ReviewGradeInput): 0 | 1 | 2 {
  const confidence = input.confidence ?? "MEDIUM";
  const outcome = input.outcome ?? (input.success ? "correct" : "incorrect");

  if (!input.success || outcome === "incorrect" || outcome === "idk") {
    return 0;
  }

  if (outcome === "correct" && confidence === "SURE") {
    return 2;
  }

  return 1;
}
