import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AnswerConfidence, AnswerOutcome } from "@/domain/services/review-grade";

type AnswerMode = "DAILY" | "QUIZ";

type SaveAnswerHistoryInput = {
  userId: string;
  knowledgeId: string;
  mode: AnswerMode;
  candidateAnswer: string | null;
  expectedAnswer: string;
  outcome: AnswerOutcome;
  confidence: AnswerConfidence;
  answeredAt?: Date;
};

type AnswerHistoryRow = {
  id: number;
  user_id: string;
  knowledge_id: string;
  mode: string;
  candidate_answer: string | null;
  expected_answer: string;
  outcome: string;
  confidence: string;
  answered_at: Date;
};

export type AnswerHistoryEntry = {
  id: number;
  userId: string;
  knowledgeId: string;
  mode: AnswerMode;
  candidateAnswer: string | null;
  expectedAnswer: string;
  outcome: AnswerOutcome;
  confidence: AnswerConfidence;
  answeredAt: Date;
};

let ensureTablePromise: Promise<void> | null = null;

async function ensureAnswerHistoryTable() {
  if (ensureTablePromise) {
    return ensureTablePromise;
  }

  ensureTablePromise = (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS answer_history (
        id BIGSERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        knowledge_id TEXT NOT NULL,
        mode TEXT NOT NULL,
        candidate_answer TEXT NULL,
        expected_answer TEXT NOT NULL,
        outcome TEXT NOT NULL,
        confidence TEXT NOT NULL,
        answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS idx_answer_history_user_knowledge_answered_at ON answer_history(user_id, knowledge_id, answered_at DESC);`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS idx_answer_history_user_outcome_answered_at ON answer_history(user_id, outcome, answered_at DESC);`
    );
  })();

  return ensureTablePromise;
}

function mapRow(row: AnswerHistoryRow): AnswerHistoryEntry {
  return {
    id: row.id,
    userId: row.user_id,
    knowledgeId: row.knowledge_id,
    mode: row.mode as AnswerMode,
    candidateAnswer: row.candidate_answer,
    expectedAnswer: row.expected_answer,
    outcome: row.outcome as AnswerOutcome,
    confidence: row.confidence as AnswerConfidence,
    answeredAt: new Date(row.answered_at)
  };
}

export async function saveAnswerHistory(input: SaveAnswerHistoryInput) {
  await ensureAnswerHistoryTable();
  await prisma.$executeRaw`
    INSERT INTO answer_history (
      user_id,
      knowledge_id,
      mode,
      candidate_answer,
      expected_answer,
      outcome,
      confidence,
      answered_at
    ) VALUES (
      ${input.userId},
      ${input.knowledgeId},
      ${input.mode},
      ${input.candidateAnswer},
      ${input.expectedAnswer},
      ${input.outcome},
      ${input.confidence},
      ${input.answeredAt ?? new Date()}
    );
  `;
}

export async function saveAnswerHistoryBatch(inputs: SaveAnswerHistoryInput[]) {
  if (inputs.length === 0) return;
  await ensureAnswerHistoryTable();
  await Promise.all(inputs.map((input) => saveAnswerHistory(input)));
}

export async function listKnowledgeAnswerHistory(input: { userId: string; knowledgeId: string; limit?: number }) {
  await ensureAnswerHistoryTable();
  const limit = input.limit ?? 10;
  const rows = await prisma.$queryRaw<AnswerHistoryRow[]>`
    SELECT
      id,
      user_id,
      knowledge_id,
      mode,
      candidate_answer,
      expected_answer,
      outcome,
      confidence,
      answered_at
    FROM answer_history
    WHERE user_id = ${input.userId}
      AND knowledge_id = ${input.knowledgeId}
    ORDER BY answered_at DESC
    LIMIT ${limit};
  `;
  return rows.map(mapRow);
}

export async function listAnswerHistoryPreviewByKnowledgeIds(input: {
  userId: string;
  knowledgeIds: string[];
  perKnowledge?: number;
}) {
  if (input.knowledgeIds.length === 0) {
    return new Map<string, AnswerHistoryEntry[]>();
  }

  await ensureAnswerHistoryTable();
  const perKnowledge = input.perKnowledge ?? 2;

  const rows = await prisma.$queryRaw<AnswerHistoryRow[]>`
    WITH ranked_history AS (
      SELECT
        id,
        user_id,
        knowledge_id,
        mode,
        candidate_answer,
        expected_answer,
        outcome,
        confidence,
        answered_at,
        ROW_NUMBER() OVER (PARTITION BY knowledge_id ORDER BY answered_at DESC) AS row_num
      FROM answer_history
      WHERE user_id = ${input.userId}
        AND knowledge_id IN (${Prisma.join(input.knowledgeIds)})
    )
    SELECT
      id,
      user_id,
      knowledge_id,
      mode,
      candidate_answer,
      expected_answer,
      outcome,
      confidence,
      answered_at
    FROM ranked_history
    WHERE row_num <= ${perKnowledge}
    ORDER BY answered_at DESC;
  `;

  const grouped = new Map<string, AnswerHistoryEntry[]>();
  for (const row of rows) {
    const mapped = mapRow(row);
    const current = grouped.get(mapped.knowledgeId) ?? [];
    current.push(mapped);
    grouped.set(mapped.knowledgeId, current);
  }

  return grouped;
}

export async function listUserAnswerHistory(input: {
  userId: string;
  sinceDays?: number;
  limit?: number;
}) {
  await ensureAnswerHistoryTable();
  const sinceDays = input.sinceDays ?? 30;
  const limit = input.limit ?? 1000;
  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - sinceDays);

  const rows = await prisma.$queryRaw<AnswerHistoryRow[]>`
    SELECT
      id,
      user_id,
      knowledge_id,
      mode,
      candidate_answer,
      expected_answer,
      outcome,
      confidence,
      answered_at
    FROM answer_history
    WHERE user_id = ${input.userId}
      AND answered_at >= ${sinceDate}
    ORDER BY answered_at DESC
    LIMIT ${limit};
  `;

  return rows.map(mapRow);
}
