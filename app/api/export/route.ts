import { NextResponse } from "next/server";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const data = await prisma.knowledge.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    count: data.length,
    items: data.map((item) => ({
      title: item.title,
      content: item.content,
      answer: item.answer,
      categoryName: item.category?.name,
      subCategory: item.subCategory ?? undefined,
      difficulty: item.difficulty ?? undefined,
      tags: item.tags,
      dateReference: item.dateReference?.toISOString()
    }))
  });
}
