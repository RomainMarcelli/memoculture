import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { isAdminUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  if (!isAdminUser(session.user.role, session.user.email)) {
    return NextResponse.json({ message: "Acces reserve a l'administrateur" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true
    }
  });

  return NextResponse.json({ items: users });
}
