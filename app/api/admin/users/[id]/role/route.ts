import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { isAdminUser } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { updateUserRoleSchema } from "@/features/settings/schemas";

type RouteProps = {
  params: { id: string };
};

export async function PATCH(request: Request, { params }: RouteProps) {
  const session = await getAuthSession();
  const userId = session?.user?.id;
  if (!userId) return unauthorized();

  if (!isAdminUser(session.user.role, session.user.email)) {
    return NextResponse.json({ message: "Acces reserve a l'administrateur" }, { status: 403 });
  }

  const payload = await request.json();
  const parsed = updateUserRoleSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ message: "Donnees invalides", issues: parsed.error.flatten() }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: params.id },
    data: { role: parsed.data.role },
    select: { id: true, email: true, name: true, role: true }
  });

  return NextResponse.json(user);
}
