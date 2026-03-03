import "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      role: "PLAYER" | "CREATOR" | "ADMIN";
    };
  }

  interface User {
    id: string;
    email: string;
    name?: string | null;
    role: "PLAYER" | "CREATOR" | "ADMIN";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: "PLAYER" | "CREATOR" | "ADMIN";
  }
}
