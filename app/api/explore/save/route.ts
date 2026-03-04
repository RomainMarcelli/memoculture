import { NextResponse } from "next/server";
import { computeSpacedRepetition } from "@/domain/services/spaced-repetition";
import { saveExternalQuestionSchema } from "@/features/explore/schemas";
import { getAuthSession } from "@/lib/auth";
import { findSimilarKnowledgeForUser } from "@/lib/duplicate-detection";
import { unauthorized } from "@/lib/http";
import { canCreateQuestions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { upsertStreakEntry } from "@/lib/gamification";

function mapDifficultyToInternal(difficulty?: "easy" | "medium" | "hard") {
  if (!difficulty) return null;
  if (difficulty === "easy") return 2;
  if (difficulty === "medium") return 3;
  return 4;
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  if (!canCreateQuestions(session.user.role, session.user.email)) {
    return NextResponse.json({ message: "Vous n'avez pas le droit d'enregistrer des questions" }, { status: 403 });
  }

  const payload = await request.json();
  const parsed = saveExternalQuestionSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const category = parsed.data.category
    ? await prisma.category.findFirst({
        where: {
          name: { contains: parsed.data.category, mode: "insensitive" }
        }
      })
    : null;

  const startLearning = computeSpacedRepetition({
    repetitionLevel: 0,
    successRate: 0,
    grade: 1
  });

  const duplicate = await findSimilarKnowledgeForUser(userId, {
    title: parsed.data.question,
    answer: parsed.data.answer
  });
  if (duplicate) {
    return NextResponse.json(
      {
        message: `Question trop proche d'une existante ("${duplicate.title}", similarite ${Math.round(duplicate.score * 100)}%).`
      },
      { status: 409 }
    );
  }

  const knowledge = await prisma.knowledge.create({
    data: {
      userId,
      title: parsed.data.question,
      content: parsed.data.question,
      answer: parsed.data.answer,
      categoryId: category?.id ?? null,
      difficulty: mapDifficultyToInternal(parsed.data.difficulty),
      tags: ["external-trivia"],
      nextReviewDate: startLearning.nextReviewDate,
      repetitionLevel: startLearning.repetitionLevel,
      successRate: startLearning.successRate
    }
  });

  await upsertStreakEntry(userId, 1);
  return NextResponse.json({ id: knowledge.id });
}
