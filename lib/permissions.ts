export const ADMIN_EMAIL = "r.marcelli31@gmail.com";

export type AppRole = "PLAYER" | "CREATOR" | "ADMIN";

export function isAdminUser(role?: string | null, email?: string | null) {
  if (role === "ADMIN") return true;
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function canCreateQuestions(role?: string | null, email?: string | null) {
  return role === "CREATOR" || isAdminUser(role, email);
}
