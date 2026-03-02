import { getAuthSession } from "@/lib/auth";

export async function requireUser() {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return null;
  }
  return session.user;
}
