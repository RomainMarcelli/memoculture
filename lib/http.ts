import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";

export async function requireUserId() {
  const session = await getAuthSession();
  return session?.user?.id ?? null;
}

export function unauthorized() {
  return NextResponse.json({ message: "Acces non autorise" }, { status: 401 });
}
