import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { updateProfileSchema } from "@/features/settings/schemas";
import { isMissingColumnError } from "@/lib/prisma-errors";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  const user = await prisma.user
    .findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        showKnowledgeDetails: true,
        createdAt: true
      }
    })
    .catch(async (error) => {
      if (!isMissingColumnError(error, "showKnowledgeDetails")) {
        throw error;
      }

      const fallback = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true
        }
      });

      if (!fallback) return null;
      return { ...fallback, showKnowledgeDetails: false };
    });

  return NextResponse.json(user);
}

export async function PATCH(request: Request) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  const payload = await request.json();
  const parsed = updateProfileSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const updated = await prisma.user
    .update({
      where: { id: userId },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.showKnowledgeDetails !== undefined
          ? { showKnowledgeDetails: parsed.data.showKnowledgeDetails }
          : {})
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        showKnowledgeDetails: true
      }
    })
    .catch(async (error) => {
      if (!isMissingColumnError(error, "showKnowledgeDetails")) {
        throw error;
      }

      const fallback = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {})
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true
        }
      });

      return { ...fallback, showKnowledgeDetails: false };
    });

  return NextResponse.json(updated);
}
