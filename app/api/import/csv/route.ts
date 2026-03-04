import { NextResponse } from "next/server";
import { csvImportSchema, importSchema } from "@/features/import-export/schemas";
import { toImportItemsFromCsv } from "@/lib/csv-import";
import { findBestDuplicateMatch, listUserKnowledgeDuplicateCandidates } from "@/lib/duplicate-detection";
import { requireUserId, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const payload = await request.json();
  const parsedCsv = csvImportSchema.safeParse(payload);
  if (!parsedCsv.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsedCsv.error.flatten() }, { status: 400 });
  }

  let items;
  try {
    items = toImportItemsFromCsv(parsedCsv.data.csv);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "CSV invalide" }, { status: 400 });
  }

  const parsed = importSchema.safeParse({ items });
  if (!parsed.success) {
    return NextResponse.json({ message: "CSV invalide", issues: parsed.error.flatten() }, { status: 400 });
  }

  const categories = await prisma.category.findMany();
  const categoriesByName = new Map(categories.map((category) => [category.name.toLowerCase(), category.id]));
  const candidates = await listUserKnowledgeDuplicateCandidates(userId);

  let imported = 0;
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
    imported += 1;
  }

  return NextResponse.json({ imported, duplicates });
}
