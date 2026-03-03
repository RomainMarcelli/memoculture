import { NextResponse } from "next/server";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

function dailyIndex(seed: string, max: number) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 2147483647;
  }
  return Math.abs(hash) % max;
}

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const total = await prisma.knowledge.count({ where: { userId } });
  if (total === 0) {
    return NextResponse.json({ item: null });
  }

  const dayKey = new Date().toISOString().slice(0, 10);
  const index = dailyIndex(`${userId}-${dayKey}`, total);

  const [item] = await prisma.knowledge.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { createdAt: "asc" },
    skip: index,
    take: 1
  });

  return NextResponse.json({ item: item ?? null });
}
