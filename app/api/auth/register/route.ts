import { NextResponse } from "next/server";
import { registerSchema } from "@/features/auth/schemas";
import { hashPassword } from "@/lib/password";
import { ADMIN_EMAIL } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const payload = await request.json();
  const parsed = registerSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ message: "Erreur de validation", issues: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email }
  });

  if (existing) {
    return NextResponse.json({ message: "Email deja utilise" }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.user.create({
    data: {
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash,
      role: parsed.data.email.trim().toLowerCase() === ADMIN_EMAIL ? "ADMIN" : "PLAYER"
    }
  });

  return NextResponse.json({ ok: true });
}
