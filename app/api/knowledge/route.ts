import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { computeSpacedRepetition } from "@/domain/services/spaced-repetition";
import { knowledgeFilterSchema, knowledgeSchema } from "@/features/knowledge/schemas";
import { getAuthSession } from "@/lib/auth";
import { requireUserId, unauthorized } from "@/lib/http";
import { canCreateQuestions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { upsertStreakEntry } from "@/lib/gamification";

export async function GET(request: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const query = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = knowledgeFilterSchema.safeParse(query);
  if (!parsed.success) {
    return NextResponse.json({ message: "Parametres invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const where: Prisma.KnowledgeWhereInput = {
    userId
  };
  if (parsed.data.q) {
    where.OR = [
      { title: { contains: parsed.data.q, mode: "insensitive" } },
      { content: { contains: parsed.data.q, mode: "insensitive" } },
      { answer: { contains: parsed.data.q, mode: "insensitive" } }
    ];
  }
  if (parsed.data.categoryId) where.categoryId = parsed.data.categoryId;
  if (parsed.data.difficulty) where.difficulty = parsed.data.difficulty;
  if (parsed.data.startDate || parsed.data.endDate) {
    where.dateReference = {
      ...(parsed.data.startDate ? { gte: new Date(parsed.data.startDate) } : {}),
      ...(parsed.data.endDate ? { lte: new Date(parsed.data.endDate) } : {})
    };
  }

  const [total, items] = await Promise.all([
    prisma.knowledge.count({ where }),
    prisma.knowledge.findMany({
      where,
      include: { category: true },
      orderBy: { [parsed.data.sortBy]: parsed.data.sortOrder },
      skip: (parsed.data.page - 1) * parsed.data.pageSize,
      take: parsed.data.pageSize
    })
  ]);

  return NextResponse.json({
    total,
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    items
  });
}

export async function POST(request: Request) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  if (!canCreateQuestions(session.user.role, session.user.email)) {
    return NextResponse.json({ message: "Vous n'avez pas le droit de creer des questions" }, { status: 403 });
  }

  const payload = await request.json();
  const parsed = knowledgeSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const startLearning = computeSpacedRepetition({
    repetitionLevel: 0,
    successRate: 0,
    grade: 1
  });

  const created = await prisma.knowledge.create({
    data: {
      title: parsed.data.title,
      content: parsed.data.content ?? parsed.data.title,
      answer: parsed.data.answer,
      categoryId: parsed.data.categoryId ?? null,
      subCategory: parsed.data.subCategory || null,
      difficulty: parsed.data.difficulty ?? null,
      dateReference: null,
      tags: parsed.data.tags,
      userId,
      nextReviewDate: startLearning.nextReviewDate,
      repetitionLevel: startLearning.repetitionLevel,
      successRate: startLearning.successRate
    },
    include: { category: true }
  });

  await upsertStreakEntry(userId, 1);

  return NextResponse.json(created, { status: 201 });
}
