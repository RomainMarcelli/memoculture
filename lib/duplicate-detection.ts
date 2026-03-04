import { prisma } from "@/lib/prisma";

const STOP_WORDS = new Set([
  "a",
  "au",
  "aux",
  "ce",
  "ces",
  "cette",
  "d",
  "de",
  "des",
  "du",
  "en",
  "est",
  "et",
  "l",
  "la",
  "le",
  "les",
  "ou",
  "pour",
  "quel",
  "quelle",
  "quelles",
  "quels",
  "qui",
  "un",
  "une"
]);

const TOKEN_CANONICAL_MAP: Record<string, string> = {
  auteur: "auteur",
  auteure: "auteur",
  auteurs: "auteur",
  ecrit: "auteur",
  ecrite: "auteur",
  ecrits: "auteur",
  ecrire: "auteur",
  ecrivain: "auteur",
  ecrivaine: "auteur",
  terre: "monde",
  mondial: "monde",
  monde: "monde",
  ocean: "ocean",
  oceans: "ocean",
  capitale: "capitale",
  capitales: "capitale"
};

export type KnowledgeDuplicateCandidate = {
  id: string;
  title: string;
  answer?: string | null;
};

export type DuplicateMatch = {
  id: string;
  title: string;
  score: number;
};

export function normalizeForDuplicate(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function tokenize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => TOKEN_CANONICAL_MAP[token] ?? token)
    .map((token) => (token.length > 4 && token.endsWith("s") ? token.slice(0, -1) : token))
    .filter((token) => !STOP_WORDS.has(token));
}

function makeNgrams(value: string, size: number) {
  const normalized = normalizeForDuplicate(value);
  if (normalized.length <= size) {
    return new Set(normalized ? [normalized] : []);
  }

  const grams = new Set<string>();
  for (let index = 0; index <= normalized.length - size; index += 1) {
    grams.add(normalized.slice(index, index + size));
  }
  return grams;
}

function jaccard(tokensA: string[], tokensB: string[]) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      intersection += 1;
    }
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function diceCoefficient(gramsA: Set<string>, gramsB: Set<string>) {
  if (gramsA.size === 0 || gramsB.size === 0) return 0;
  let overlap = 0;
  for (const gram of gramsA) {
    if (gramsB.has(gram)) {
      overlap += 1;
    }
  }
  return (2 * overlap) / (gramsA.size + gramsB.size);
}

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

export function titleSemanticSimilarity(titleA: string, titleB: string) {
  const normalizedA = normalizeForDuplicate(titleA);
  const normalizedB = normalizeForDuplicate(titleB);

  if (!normalizedA || !normalizedB) return 0;
  if (normalizedA === normalizedB) return 1;

  const inclusionScore =
    normalizedA.length >= 10 && normalizedB.length >= 10 &&
    (normalizedA.includes(normalizedB) || normalizedB.includes(normalizedA))
      ? 0.92
      : 0;

  const tokenScore = jaccard(tokenize(titleA), tokenize(titleB));
  const trigramScore = diceCoefficient(makeNgrams(titleA, 3), makeNgrams(titleB, 3));
  const levDistance = levenshteinDistance(normalizedA, normalizedB);
  const levScore = 1 - levDistance / Math.max(normalizedA.length, normalizedB.length);

  const blendedScore = 0.45 * tokenScore + 0.35 * trigramScore + 0.2 * Math.max(0, levScore);
  return Math.max(inclusionScore, Number(blendedScore.toFixed(3)));
}

export function duplicateSimilarityScore(input: { title: string; answer?: string | null }, candidate: KnowledgeDuplicateCandidate) {
  const titleScore = titleSemanticSimilarity(input.title, candidate.title);

  const normalizedAnswer = normalizeForDuplicate(input.answer ?? "");
  const normalizedCandidateAnswer = normalizeForDuplicate(candidate.answer ?? "");
  const sameAnswer = Boolean(normalizedAnswer && normalizedCandidateAnswer && normalizedAnswer === normalizedCandidateAnswer);

  const score = Math.min(1, titleScore + (sameAnswer ? 0.12 : 0));
  return { score: Number(score.toFixed(3)), sameAnswer };
}

function isSemanticDuplicate(score: number, sameAnswer: boolean) {
  if (sameAnswer) {
    return score >= 0.78;
  }
  return score >= 0.88;
}

export function findBestDuplicateMatch(
  input: { title: string; answer?: string | null },
  candidates: KnowledgeDuplicateCandidate[]
): DuplicateMatch | null {
  let best: DuplicateMatch | null = null;

  for (const candidate of candidates) {
    const { score, sameAnswer } = duplicateSimilarityScore(input, candidate);
    if (!isSemanticDuplicate(score, sameAnswer)) continue;

    if (!best || score > best.score) {
      best = {
        id: candidate.id,
        title: candidate.title,
        score
      };
    }
  }

  return best;
}

export async function listUserKnowledgeDuplicateCandidates(userId: string) {
  const existing = await prisma.knowledge.findMany({
    where: { userId },
    select: { id: true, title: true, answer: true }
  });
  return existing satisfies KnowledgeDuplicateCandidate[];
}

export async function findSimilarKnowledgeForUser(userId: string, input: { title: string; answer?: string | null }) {
  const existing = await listUserKnowledgeDuplicateCandidates(userId);
  return findBestDuplicateMatch(input, existing);
}

export async function hasDuplicateKnowledgeTitle(userId: string, title: string, answer?: string | null) {
  const match = await findSimilarKnowledgeForUser(userId, { title, answer });
  return Boolean(match);
}

export async function userKnowledgeTitleSet(userId: string) {
  const existing = await prisma.knowledge.findMany({
    where: { userId },
    select: { title: true }
  });
  return new Set(existing.map((item) => normalizeForDuplicate(item.title)));
}
