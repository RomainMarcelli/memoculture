import { NextRequest, NextResponse } from "next/server";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { getErrorAnalysisSummary, listRecentFailedKnowledge } from "@/lib/review-insights";

export async function GET(request: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const mode = request.nextUrl.searchParams.get("mode") ?? "due";
  if (mode === "errors") {
    const [items, analysis] = await Promise.all([
      listRecentFailedKnowledge(userId),
      getErrorAnalysisSummary(userId)
    ]);

    return NextResponse.json({ mode, items, analysis });
  }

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

  return NextResponse.json({ mode: "due", items });
}
