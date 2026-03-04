import { NextResponse } from "next/server";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type RouteProps = {
  params: { id: string };
};

export async function POST(_: Request, { params }: RouteProps) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const existing = await prisma.knowledge.findFirst({
    where: { id: params.id, userId },
    select: { id: true, repetitionLevel: true, successRate: true }
  });

  if (!existing) {
    return NextResponse.json({ message: "Question introuvable" }, { status: 404 });
  }

  const updated = await prisma.knowledge.update({
    where: { id: params.id },
    data: {
      nextReviewDate: new Date(),
      repetitionLevel: Math.max(0, existing.repetitionLevel - 1),
      successRate: Math.max(0, existing.successRate - 5)
    },
    select: {
      id: true,
      nextReviewDate: true,
      repetitionLevel: true,
      successRate: true
    }
  });

  return NextResponse.json(updated);
}
