const FR_STOP_WORDS = new Set([
  "a",
  "au",
  "aux",
  "ce",
  "ces",
  "cette",
  "d",
  "dans",
  "de",
  "des",
  "du",
  "en",
  "et",
  "l",
  "la",
  "le",
  "les",
  "mon",
  "ma",
  "mes",
  "pour",
  "son",
  "sa",
  "ses",
  "sur",
  "ta",
  "te",
  "tes",
  "ton",
  "un",
  "une",
  "vos",
  "votre"
]);

export type AnswerOutcome = "correct" | "almost" | "incorrect";

export type AnswerEvaluation = {
  outcome: AnswerOutcome;
  isCorrect: boolean;
  isAlmost: boolean;
  expectedNormalized: string;
  candidateNormalized: string;
};

export function normalizeAnswer(value: string) {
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
    .filter(Boolean);
}

function significantTokens(value: string) {
  return tokenize(value).filter((token) => !FR_STOP_WORDS.has(token));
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

export function evaluateAnswer(input: { expected: string; candidate: string }): AnswerEvaluation {
  const expected = normalizeAnswer(input.expected);
  const candidate = normalizeAnswer(input.candidate);
  if (candidate.length === 0 || expected.length === 0) {
    return {
      outcome: "incorrect",
      isCorrect: false,
      isAlmost: false,
      expectedNormalized: expected,
      candidateNormalized: candidate
    };
  }

  if (candidate === expected) {
    return {
      outcome: "correct",
      isCorrect: true,
      isAlmost: false,
      expectedNormalized: expected,
      candidateNormalized: candidate
    };
  }

  let isAlmost = false;

  if (expected.length >= 3 && candidate.includes(expected)) {
    isAlmost = true;
  }

  if (candidate.length >= 5 && expected.includes(candidate)) {
    isAlmost = true;
  }

  const expectedTokens = significantTokens(input.expected);
  const candidateTokens = significantTokens(input.candidate);
  if (expectedTokens.length > 0 && candidateTokens.length > 0) {
    const common = expectedTokens.filter((token) => candidateTokens.includes(token));
    if (common.some((token) => /\d/.test(token))) {
      isAlmost = true;
    }
    if (common.some((token) => token.length >= 4)) {
      isAlmost = true;
    }
  }

  const distance = levenshteinDistance(expected, candidate);
  const maxLength = Math.max(expected.length, candidate.length);
  if (maxLength > 0 && distance / maxLength <= 0.2) {
    isAlmost = true;
  }

  return {
    outcome: isAlmost ? "almost" : "incorrect",
    isCorrect: false,
    isAlmost,
    expectedNormalized: expected,
    candidateNormalized: candidate
  };
}

export function isDailyAnswerCorrect(input: { expected: string; candidate: string }) {
  const evaluation = evaluateAnswer(input);
  return evaluation.isCorrect || evaluation.isAlmost;
}
