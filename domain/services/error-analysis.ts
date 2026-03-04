import { normalizeAnswer } from "@/domain/services/answer-normalization";
import type { AnswerOutcome } from "@/domain/services/review-grade";

export type ErrorType = "orthographe" | "oubli_partiel" | "confusion_notion" | "aucune_reponse";

export type ErrorClassification = {
  type: ErrorType;
  tip: string;
};

type ClassifyInput = {
  candidateAnswer: string | null;
  expectedAnswer: string;
  outcome: AnswerOutcome;
};

function levenshteinDistance(a: string, b: string) {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  const current = Array.from({ length: b.length + 1 }, () => 0);

  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      previous[j] = current[j];
    }
  }

  return previous[b.length];
}

function tokens(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function classifyAnswerError(input: ClassifyInput): ErrorClassification {
  if (input.outcome === "idk" || !input.candidateAnswer?.trim()) {
    return {
      type: "aucune_reponse",
      tip: "Repondez meme brievement, puis corrigez: l'effort de rappel ameliore la memorisation."
    };
  }

  const candidateNormalized = normalizeAnswer(input.candidateAnswer);
  const expectedNormalized = normalizeAnswer(input.expectedAnswer);
  if (!candidateNormalized || !expectedNormalized) {
    return {
      type: "confusion_notion",
      tip: "Revoyez la definition cle puis refaites 2 rappels espaces aujourd'hui."
    };
  }

  const distance = levenshteinDistance(candidateNormalized, expectedNormalized);
  const ratio = distance / Math.max(candidateNormalized.length, expectedNormalized.length);
  if (ratio <= 0.2 && Math.min(candidateNormalized.length, expectedNormalized.length) >= 5) {
    return {
      type: "orthographe",
      tip: "Tres proche: concentrez-vous sur l'orthographe exacte et les accents."
    };
  }

  const candidateTokens = tokens(input.candidateAnswer);
  const expectedTokens = tokens(input.expectedAnswer);
  const expectedSet = new Set(expectedTokens);
  const overlap = candidateTokens.filter((token) => expectedSet.has(token)).length;
  const overlapRatio = expectedTokens.length > 0 ? overlap / expectedTokens.length : 0;

  if (input.outcome === "almost" || overlapRatio >= 0.45) {
    return {
      type: "oubli_partiel",
      tip: "Vous etes proche: memorisez le mot manquant et rejouez cette carte dans la journee."
    };
  }

  return {
    type: "confusion_notion",
    tip: "Confusion de notion: comparez cette reponse avec une notion voisine avant de retester."
  };
}

export function summarizeErrorTypes(
  entries: Array<{ candidateAnswer: string | null; expectedAnswer: string; outcome: AnswerOutcome }>
) {
  const counts: Record<ErrorType, number> = {
    orthographe: 0,
    oubli_partiel: 0,
    confusion_notion: 0,
    aucune_reponse: 0
  };

  for (const entry of entries) {
    if (entry.outcome === "correct") continue;
    const classification = classifyAnswerError(entry);
    counts[classification.type] += 1;
  }

  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const dominant = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "confusion_notion") as ErrorType;
  const dominantTip = classifyAnswerError({
    candidateAnswer: entries.find((entry) => entry.outcome !== "correct")?.candidateAnswer ?? null,
    expectedAnswer: entries.find((entry) => entry.outcome !== "correct")?.expectedAnswer ?? "",
    outcome: entries.find((entry) => entry.outcome !== "correct")?.outcome ?? "incorrect"
  }).tip;

  return {
    total,
    counts,
    dominant,
    dominantTip
  };
}
