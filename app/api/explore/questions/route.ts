import { NextRequest, NextResponse } from "next/server";
import { exploreQuerySchema } from "@/features/explore/schemas";
import { requireUserId, unauthorized } from "@/lib/http";
import { fetchTriviaQuestions } from "@/lib/externalTriviaService";

export async function GET(request: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return unauthorized();

  const query = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = exploreQuerySchema.safeParse(query);
  if (!parsed.success) {
    return NextResponse.json({ message: "Parametres invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const questions = await fetchTriviaQuestions(parsed.data);
    return NextResponse.json({ items: questions });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Erreur API externe" },
      { status: 502 }
    );
  }
}
