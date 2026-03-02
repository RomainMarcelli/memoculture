import { NextResponse } from "next/server";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const item = await prisma.knowledge.findFirst({
    where: { userId },
    include: { category: true },
    orderBy: [{ successRate: "asc" }, { nextReviewDate: "asc" }, { createdAt: "asc" }]
  });

  if (!item) {
    return NextResponse.json({ item: null });
  }

  return NextResponse.json({ item });
}
