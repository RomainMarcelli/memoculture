export function normalizeAnswer(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function isDailyAnswerCorrect(input: { expected: string; candidate: string }) {
  const expected = normalizeAnswer(input.expected);
  const candidate = normalizeAnswer(input.candidate);
  return candidate.length > 0 && candidate === expected;
}
