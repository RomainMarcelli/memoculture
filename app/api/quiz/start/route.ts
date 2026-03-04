import { NextResponse } from "next/server";
import { quizStartSchema } from "@/features/quiz/schemas";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const payload = await request.json();
  const parsed = quizStartSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const where = {
    userId,
    ...(parsed.data.categoryId ? { categoryId: parsed.data.categoryId } : {}),
    ...(parsed.data.difficulty ? { difficulty: parsed.data.difficulty } : {}),
    ...(parsed.data.dueNow ? { nextReviewDate: { lte: new Date() } } : {})
  };
  const total = parsed.data.total;
  const now = new Date();
  let items: Awaited<ReturnType<typeof prisma.knowledge.findMany>> = [];

  if (parsed.data.mixMode) {
    const dueTarget = Math.max(1, Math.round(total * 0.8));
    const newTarget = Math.max(0, total - dueTarget);

    const dueCandidates = await prisma.knowledge.findMany({
      where: {
        ...where,
        nextReviewDate: { lte: now }
      },
      include: { category: true },
      orderBy: [{ nextReviewDate: "asc" }, { successRate: "asc" }],
      take: 120
    });

    const selectedDue = dueCandidates.slice(0, dueTarget);
    const selectedIds = new Set(selectedDue.map((item) => item.id));

    const newCandidates = await prisma.knowledge.findMany({
      where: {
        ...where,
        id: { notIn: Array.from(selectedIds) },
        repetitionLevel: { lte: 0 },
        successRate: { lte: 0.2 }
      },
      include: { category: true },
      orderBy: { createdAt: "desc" },
      take: 120
    });

    const selectedNew = newCandidates.slice(0, newTarget);
    for (const item of selectedNew) selectedIds.add(item.id);

    const remaining = total - (selectedDue.length + selectedNew.length);
    let filler: typeof selectedDue = [];
    if (remaining > 0) {
      filler = await prisma.knowledge.findMany({
        where: {
          ...where,
          id: { notIn: Array.from(selectedIds) }
        },
        include: { category: true },
        orderBy: { createdAt: "desc" },
        take: remaining
      });
    }

    items = [...selectedDue, ...selectedNew, ...filler];
  } else {
    const randomItems = await prisma.knowledge.findMany({
      where,
      include: { category: true },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    items = randomItems.sort(() => Math.random() - 0.5).slice(0, total);
  }

  const session = await prisma.quizSession.create({
    data: {
      userId,
      score: 0,
      total: items.length,
      ratio: 0
    }
  });

  return NextResponse.json({
    sessionId: session.id,
    items
  });
}
