/**
 * NextAuth type augmentation.
 * Extends the built-in Session/JWT types to include `id` on the user object.
 * Imported once here; TypeScript picks it up project-wide.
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
