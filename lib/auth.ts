import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { nextCookies } from "better-auth/next-js"

// Exception à la convention : l'adapter Better Auth a besoin du client `db`. C'est le seul
// fichier hors `features/*/repositories/` autorisé à importer `@/db`.
import { db } from "@/db"
import * as schema from "@/db/schemas"
import type { UserSqlInfer } from "@/db/schemas"
import { AUTH_COOKIE_PREFIX } from "@/lib/auth-cookie"
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy"

type AccountStatus = Pick<UserSqlInfer, "banned" | "banExpires" | "archivedAt">

// `findUserById` renvoie le type User de base : les champs additionnels y sont bien,
// mais non typés.
function accountStatusFactory(user: object): AccountStatus {
  const { banned, banExpires, archivedAt } = user as Partial<AccountStatus>
  return {
    banned: banned ?? false,
    banExpires: banExpires ?? null,
    archivedAt: archivedAt ?? null,
  }
}

export const AUTH_ERROR = {
  accountBlocked: "ACCOUNT_BLOCKED",
  accountArchived: "ACCOUNT_ARCHIVED",
} as const

export const auth = betterAuth({
  appName: "Dynasty 8",
  // BETTER_AUTH_SECRET et BETTER_AUTH_URL sont lus depuis l'environnement.
  database: drizzleAdapter(db, { provider: "pg", schema }),

  emailAndPassword: {
    enabled: true,
    // Pas d'inscription publique : les comptes sont créés par un membre qui a `account:create`.
    disableSignUp: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    revokeSessionsOnPasswordReset: true,
  },

  user: {
    additionalFields: {
      roleId: { type: "string", required: false, input: false },
      banned: { type: "boolean", defaultValue: false, input: false },
      banReason: { type: "string", required: false, input: false },
      banExpires: { type: "date", required: false, input: false },
      mustChangePassword: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
      archivedAt: { type: "date", required: false, input: false },
    },
  },

  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/change-password": { window: 60, max: 5 },
    },
  },

  advanced: {
    cookiePrefix: AUTH_COOKIE_PREFIX,
  },

  databaseHooks: {
    session: {
      create: {
        // Refuse la connexion d'un compte archivé ou bloqué ; lève le blocage échu.
        before: async (session, ctx) => {
          if (!ctx) return
          const user = await ctx.context.internalAdapter.findUserById(
            session.userId
          )
          if (!user) return false
          const status = accountStatusFactory(user)
          if (status.archivedAt) {
            throw new APIError("FORBIDDEN", {
              message: AUTH_ERROR.accountArchived,
            })
          }
          if (status.banned) {
            const expired =
              status.banExpires instanceof Date &&
              status.banExpires <= new Date()
            if (!expired) {
              throw new APIError("FORBIDDEN", {
                message: AUTH_ERROR.accountBlocked,
              })
            }
            await ctx.context.internalAdapter.updateUser(user.id, {
              banned: false,
              banReason: null,
              banExpires: null,
            })
          }
        },
      },
    },
  },

  hooks: {
    // Un changement de mot de passe réussi lève l'obligation de changement forcé.
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/change-password") return
      if (ctx.context.returned instanceof APIError) return
      const userId = ctx.context.session?.user.id
      if (!userId) return
      await ctx.context.internalAdapter.updateUser(userId, {
        mustChangePassword: false,
      })
    }),
  },

  // nextCookies doit rester le dernier plugin.
  plugins: [nextCookies()],
})

export type AuthSession = typeof auth.$Infer.Session
