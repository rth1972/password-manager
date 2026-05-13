/**
 * NextAuth type augmentation — extends Session and JWT with `id`.
 * This file is imported once by lib/auth.ts; TypeScript then applies
 * the augmentation project-wide automatically.
 */
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }

  interface User {
    id: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
  }
}

export {};
