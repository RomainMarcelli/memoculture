export type BadgeCode = "FIRST_REVIEW" | "STREAK_7" | "STREAK_30" | "KNOWLEDGE_100";

export function badgesToGrant(input: {
  totalKnowledges: number;
  streak: number;
  hasReviewedOnce: boolean;
  existingCodes: BadgeCode[];
}): BadgeCode[] {
  const candidate: BadgeCode[] = [];

  if (input.hasReviewedOnce) candidate.push("FIRST_REVIEW");
  if (input.streak >= 7) candidate.push("STREAK_7");
  if (input.streak >= 30) candidate.push("STREAK_30");
  if (input.totalKnowledges >= 100) candidate.push("KNOWLEDGE_100");

  return candidate.filter((code) => !input.existingCodes.includes(code));
}
