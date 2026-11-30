import crypto from "crypto";
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import DiscordProvider from "next-auth/providers/discord";
import GitHubProvider from "next-auth/providers/github";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import prisma from "./prisma";
import { logAction } from "./serverLogger";
import { verifyLinkToken } from "./linkToken";
import { formatDisplayPhone } from "./phone";
import {
  findUserByEmailSafe,
  findUserByIdentifierSafe,
  isArchived2025Identifier,
} from "./userLookup";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "credentials",
    credentials: {
      identifier: { label: "Email or Phone", type: "text" },
      phone: { label: "Phone", type: "text" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const rawIdentifier = (
        credentials?.identifier ||
        credentials?.phone ||
        ""
      ).trim();

      if (!rawIdentifier || !credentials?.password) {
        throw new Error("MISSING_CREDENTIALS");
      }

      const user = await findUserByIdentifierSafe(rawIdentifier);

      if (!user) {
        const archived = await isArchived2025Identifier(rawIdentifier);
        if (archived) {
          throw new Error("ARCHIVED_2025_ACCOUNT");
        }
        throw new Error("USER_NOT_FOUND");
      }

      if (user.isDeactivated) {
        throw new Error("ACCOUNT_DEACTIVATED");
      }

      if (!user.password) {
        throw new Error("OAUTH_ONLY");
      }

      if (!user.emailVerified) {
        throw new Error("EMAIL_NOT_VERIFIED");
      }

      const isPasswordValid = await bcrypt.compare(
        credentials.password,
        user.password
      );

      if (!isPasswordValid) {
        throw new Error("INVALID_PASSWORD");
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { lastLogin2026At: new Date() },
      });

      logAction(user.id, "LOGIN", "User logged in via credentials").catch(
        () => {}
      );

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: formatDisplayPhone(user.phone),
        isAdmin: user.isAdmin,
        isBodyguard: user.isBodyguard,
        avatarUrl: user.avatarUrl,
        is2025Member: user.edition2025Member || Boolean(user.ticket),
      };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

if (process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET) {
  providers.push(
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
    })
  );
}

if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  providers.push(
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    })
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async signIn({ user, account }) {
      if (!account || account.provider === "credentials") {
        return true;
      }

      const provider = account.provider;
      const providerAccountId = account.providerAccountId;

      // 1. Check explicit account-link intent cookie (user clicked "Connect Google" in profile/enroll)
      try {
        const cookieStore = await cookies();
        const linkToken = cookieStore.get("kiki_link_uid")?.value;
        const targetUserId = verifyLinkToken(linkToken);

        if (targetUserId) {
          const targetUser = await prisma.user.findUnique({
            where: { id: targetUserId },
          });

          if (targetUser) {
            await prisma.oAuthAccount.upsert({
              where: {
                provider_providerAccountId: { provider, providerAccountId },
              },
              update: {
                userId: targetUser.id,
                providerEmail: user.email || null,
              },
              create: {
                userId: targetUser.id,
                provider,
                providerAccountId,
                providerEmail: user.email || null,
              },
            });

            await prisma.user.update({
              where: { id: targetUser.id },
              data: {
                lastLogin2026At: new Date(),
                ...(!targetUser.avatarUrl && user.image
                  ? { avatarUrl: user.image }
                  : {}),
              },
            });

            try {
              cookieStore.delete("kiki_link_uid");
            } catch {
              // ignore cookie delete in immutable header context
            }
            return true;
          }
        }
      } catch {
        // cookies() unavailable or failed; continue normal OAuth lookup
      }

      // 2. Existing OAuthAccount?
      const existingOAuth = await prisma.oAuthAccount.findUnique({
        where: {
          provider_providerAccountId: { provider, providerAccountId },
        },
        include: { user: true },
      });

      if (existingOAuth) {
        if (existingOAuth.user.archived2025 || existingOAuth.user.isDeactivated) {
          return false;
        }
        await prisma.user.update({
          where: { id: existingOAuth.user.id },
          data: {
            lastLogin2026At: new Date(),
            ...(!existingOAuth.user.avatarUrl && user.image
              ? { avatarUrl: user.image }
              : {}),
          },
        });
        logAction(
          existingOAuth.user.id,
          "LOGIN_OAUTH",
          `Logged in via ${provider}`
        ).catch(() => {});
        return true;
      }

      // 3. Match existing User (including 2025 accounts) by email
      if (user.email) {
        const existingByEmail = await findUserByEmailSafe(user.email);

        if (existingByEmail) {
          if (existingByEmail.isDeactivated) {
            return false;
          }
          await prisma.oAuthAccount.create({
            data: {
              userId: existingByEmail.id,
              provider,
              providerAccountId,
              providerEmail: user.email,
            },
          });

          await prisma.user.update({
            where: { id: existingByEmail.id },
            data: {
              emailVerified: true,
              lastLogin2026At: new Date(),
              avatarUrl: existingByEmail.avatarUrl || user.image || null,
              edition2025Member:
                existingByEmail.edition2025Member ||
                Boolean(existingByEmail.ticket),
            },
          });

          logAction(
            existingByEmail.id,
            "OAUTH_AUTO_LINK",
            `Auto-linked ${provider} to existing account by email`
          ).catch(() => {});
          return true;
        }
      }

      // 4. Create brand-new 2026 User with unique oauth placeholder phone (avoids MongoDB E11000 on legacy unique index)
      const safeEmail = (
        user.email || `${provider}-${providerAccountId}@oauth.kiki.local`
      ).toLowerCase();

      const newUser = await prisma.user.create({
        data: {
          name: user.name || safeEmail.split("@")[0] || "KIKI Guest",
          email: safeEmail,
          phone: `oauth:${crypto.randomUUID()}`,
          emailVerified: true,
          archived2025: false,
          lastLogin2026At: new Date(),
          avatarUrl: user.image || null,
          oauthAccounts: {
            create: {
              provider,
              providerAccountId,
              providerEmail: user.email || null,
            },
          },
        },
      });

      logAction(
        newUser.id,
        "REGISTER_OAUTH",
        `Registered new user via ${provider}`
      ).catch(() => {});

      return true;
    },

    async jwt({ token, user, account, trigger, session }) {
      // Handle session.update() (e.g. profile update or 2025 legacy account merge)
      if (trigger === "update" && session) {
        const targetId =
          (session as { mergedUserId?: string }).mergedUserId || token.id;
        if (targetId) {
          const refreshed = await prisma.user.findUnique({
            where: { id: targetId },
            include: { ticket: { select: { id: true } } },
          });
          if (refreshed) {
            token.id = refreshed.id;
            token.name = refreshed.name;
            token.email = refreshed.email;
            token.phone = formatDisplayPhone(refreshed.phone);
            token.isAdmin = refreshed.isAdmin;
            token.isBodyguard = refreshed.isBodyguard;
            token.avatarUrl = refreshed.avatarUrl;
            token.is2025Member =
              refreshed.edition2025Member || Boolean(refreshed.ticket);
          }
        }
        return token;
      }

      // Initial sign-in
      if (account) {
        if (account.provider === "credentials" && user) {
          token.id = user.id;
          token.name = user.name;
          token.email = user.email;
          token.phone = user.phone;
          token.isAdmin = user.isAdmin;
          token.isBodyguard = user.isBodyguard;
          token.avatarUrl = user.avatarUrl ?? null;
          token.is2025Member = user.is2025Member ?? false;
        } else {
          const oauth = await prisma.oAuthAccount.findUnique({
            where: {
              provider_providerAccountId: {
                provider: account.provider,
                providerAccountId: account.providerAccountId,
              },
            },
            include: {
              user: {
                include: { ticket: { select: { id: true } } },
              },
            },
          });

          if (oauth?.user) {
            token.id = oauth.user.id;
            token.name = oauth.user.name;
            token.email = oauth.user.email;
            token.phone = formatDisplayPhone(oauth.user.phone);
            token.isAdmin = oauth.user.isAdmin;
            token.isBodyguard = oauth.user.isBodyguard;
            token.avatarUrl = oauth.user.avatarUrl;
            token.is2025Member =
              oauth.user.edition2025Member || Boolean(oauth.user.ticket);
          }
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.name = (token.name as string) || session.user.name;
        session.user.email = token.email;
        session.user.phone = token.phone || "";
        session.user.isAdmin = Boolean(token.isAdmin);
        session.user.isBodyguard = Boolean(token.isBodyguard);
        session.user.avatarUrl = token.avatarUrl ?? null;
        session.user.is2025Member = Boolean(token.is2025Member);
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};
