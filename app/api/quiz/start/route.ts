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
    ...(parsed.data.difficulty ? { difficulty: parsed.data.difficulty } : {})
  };

  const randomItems = await prisma.knowledge.findMany({
    where,
    include: { category: true },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  const items = randomItems.sort(() => Math.random() - 0.5).slice(0, parsed.data.total);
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
