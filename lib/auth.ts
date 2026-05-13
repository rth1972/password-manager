import type { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import { compare } from "bcryptjs";
import { rateLimit } from "./rateLimit";
import { decrypt } from "./encryption";
import { verify2FAToken } from "./twoFactor";

// Augments Session and JWT with `id` — applied project-wide from here
import "./next-auth-types";

const IS_PROD = process.env.NODE_ENV === "production";

export const authOptions: AuthOptions = {
  session: {
    strategy: "jwt",
    maxAge:   60 * 60 * 8,
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email:    { label: "Email",    type: "email"    },
        password: { label: "Password", type: "password" },
        token:    { label: "2FA Code", type: "text"     },
      },
      async authorize(credentials, req) {
        const email = credentials?.email?.toLowerCase().trim() ?? "";
        const ip    = (req?.headers?.["x-forwarded-for"] as string)
          ?.split(",")[0]?.trim() ?? "unknown";

        const rl = rateLimit(`login:${email}:${ip}`, 10, 15 * 60 * 1000);
        if (!rl.allowed) {
          throw new Error("Too many login attempts. Please wait 15 minutes.");
        }

        const MAX_INPUT_LENGTH = 256;
        if (
          !credentials?.email    || credentials.email.length    > MAX_INPUT_LENGTH ||
          !credentials?.password || credentials.password.length > MAX_INPUT_LENGTH
        ) {
          return null;
        }

        const user = await prisma.user.findUnique({ where: { email } });

        const dummyHash = "$2a$12$invalidhashfortimingprotectiononly000000000000000000000";
        const isValid   = user?.password
          ? await compare(credentials.password, user.password)
          : await compare(credentials.password, dummyHash).then(() => false);

        if (!user || !isValid) return null;

        if (user.twoFactorEnabled && user.twoFactorSecret) {
          const token = credentials?.token;
          if (!token) throw new Error("2FA_REQUIRED");
          const secret = decrypt(user.twoFactorSecret);
          if (!verify2FAToken(secret, token)) throw new Error("INVALID_2FA");
        }

        return { id: user.id, email: user.email ?? "", name: user.name ?? null };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token.id) session.user.id = token.id;
      return session;
    },
  },
  pages: { signIn: "/login" },
  debug: !IS_PROD,
};
