import { NextResponse } from "next/server";
import { knowledgeUpdateSchema } from "@/features/knowledge/schemas";
import { getAuthSession } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { isAdminUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type RouteProps = {
  params: { id: string };
};

export async function PATCH(request: Request, { params }: RouteProps) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  const isAdmin = isAdminUser(session.user.role, session.user.email);
  if (!isAdmin) {
    return NextResponse.json({ message: "Acces reserve a l'administrateur" }, { status: 403 });
  }

  const existing = await prisma.knowledge.findFirst({
    where: { id: params.id, userId }
  });
  if (!existing) {
    return NextResponse.json({ message: "Question introuvable" }, { status: 404 });
  }

  const payload = await request.json();
  const parsed = knowledgeUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const updated = await prisma.knowledge.update({
    where: { id: params.id },
    data: {
      title: parsed.data.title,
      content: parsed.data.content ?? parsed.data.title,
      answer: parsed.data.answer,
      categoryId: parsed.data.categoryId ?? null,
      difficulty: parsed.data.difficulty ?? null,
      subCategory: parsed.data.subCategory ?? null,
      tags: parsed.data.tags ?? existing.tags
    },
    include: { category: true }
  });

  return NextResponse.json(updated);
}

export async function DELETE(_: Request, { params }: RouteProps) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  const isAdmin = isAdminUser(session.user.role, session.user.email);
  if (!isAdmin) {
    return NextResponse.json({ message: "Acces reserve a l'administrateur" }, { status: 403 });
  }

  const existing = await prisma.knowledge.findFirst({
    where: { id: params.id, userId },
    select: { id: true }
  });
  if (!existing) {
    return NextResponse.json({ message: "Question introuvable" }, { status: 404 });
  }

  await prisma.knowledge.delete({
    where: { id: params.id }
  });

  return NextResponse.json({ ok: true });
}
