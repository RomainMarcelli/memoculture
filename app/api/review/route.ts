import { NextResponse } from "next/server";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const items = await prisma.knowledge.findMany({
    where: {
      userId,
      nextReviewDate: {
        lte: new Date()
      }
    },
    include: { category: true },
    orderBy: [{ nextReviewDate: "asc" }, { successRate: "asc" }]
  });

  return NextResponse.json({ items });
}
