import { NextResponse } from "next/server";
import { importSchema } from "@/features/import-export/schemas";
import { findBestDuplicateMatch, listUserKnowledgeDuplicateCandidates } from "@/lib/duplicate-detection";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const payload = await request.json();
  const parsed = importSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const categories = await prisma.category.findMany();
  const categoriesByName = new Map(categories.map((category) => [category.name.toLowerCase(), category.id]));
  const candidates = await listUserKnowledgeDuplicateCandidates(userId);

  const created = [];
  let duplicates = 0;
  for (const item of parsed.data.items) {
    const duplicate = findBestDuplicateMatch(
      { title: item.title, answer: item.answer },
      candidates
    );
    if (duplicate) {
      duplicates += 1;
      continue;
    }

    const categoryId = item.categoryName ? categoriesByName.get(item.categoryName.toLowerCase()) ?? null : null;

    const knowledge = await prisma.knowledge.create({
      data: {
        userId,
        categoryId,
        title: item.title,
        content: item.content,
        answer: item.answer,
        subCategory: item.subCategory ?? null,
        difficulty: item.difficulty ?? null,
        tags: item.tags,
        dateReference: item.dateReference ? new Date(item.dateReference) : null,
        nextReviewDate: new Date(),
        repetitionLevel: 0,
        successRate: 0
      }
    });
    candidates.push({ id: knowledge.id, title: knowledge.title, answer: knowledge.answer });
    created.push(knowledge.id);
  }

  return NextResponse.json({ imported: created.length, duplicates });
}
