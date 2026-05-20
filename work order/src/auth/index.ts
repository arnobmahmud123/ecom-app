import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { signInSchema } from "@/auth/schema";
import { env } from "@/lib/env";
import { type AppRole, type PermissionCode } from "@/lib/rbac";
import { authenticateUser, getAccessContextForUserId } from "@/server/access-control";

const credentialsProvider = Credentials({
  name: "Credentials",
  credentials: {
    email: { label: "Email", type: "email" },
    password: { label: "Password", type: "password" }
  },
  async authorize(rawCredentials) {
    const credentials = signInSchema.parse(rawCredentials);
    return authenticateUser(credentials.email, credentials.password);
  }
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: env.AUTH_SECRET ?? (process.env.NODE_ENV === "production" ? undefined : "preserveflow-dev-secret"),
  session: {
    strategy: "jwt"
  },
  pages: {
    signIn: "/sign-in"
  },
  providers: [credentialsProvider],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.roles = user.roles;
        token.permissions = user.permissions;
        token.contractorId = user.contractorId;
        return token;
      }

      if (token.sub) {
        const accessContext = await getAccessContextForUserId(token.sub);

        if (accessContext) {
          token.roles = accessContext.roles;
          token.permissions = accessContext.permissions;
          token.contractorId = accessContext.contractorId;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.roles = (token.roles ?? []) as AppRole[];
        session.user.permissions = (token.permissions ?? []) as PermissionCode[];
        session.user.contractorId = token.contractorId as string | null | undefined;
      }

      return session;
    }
  }
});
