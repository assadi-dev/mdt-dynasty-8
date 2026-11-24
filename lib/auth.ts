import { cimd } from "@better-auth/cimd"
import { fetchClientMetadataResource } from "@better-auth/cimd/node"
import { mcp } from "@better-auth/mcp"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError } from "better-auth/api"
import { nextCookies } from "better-auth/next-js"
import { jwt } from "better-auth/plugins"

import { ENV } from "@/core/env"
import { MCP_ENDPOINT_PATH } from "@/core/mcp"
import { APP_PAGES } from "@/core/page-and-routes"
// Exception à la convention : l'adapter Better Auth a besoin du client `db`. C'est le seul
// fichier hors `features/*/repositories/` autorisé à importer `@/db`.
import { db } from "@/db"
import * as schema from "@/db/schemas"
import type { UserSqlInfer } from "@/db/schemas"
import { hasActiveSuspension } from "@/db/utils/suspensions"
import { AUTH_COOKIE_PREFIX } from "@/lib/auth-cookie"
import { MIN_PASSWORD_LENGTH } from "@/lib/password-policy"

// L'identifiant de la ressource protégée (RFC 8707 / 9728) : l'adresse publique du serveur MCP. Les jetons
// émis lui sont liés (audience) ; `requireMcpAuth` doit recevoir la même valeur.
export const MCP_RESOURCE = new URL(
  MCP_ENDPOINT_PATH,
  ENV.BETTER_AUTH_URL
).toString()

// `findUserById` renvoie le type User de base : les champs additionnels y sont bien,
// mais non typés.
function isArchived(user: object) {
  const { archivedAt } = user as Partial<Pick<UserSqlInfer, "archivedAt">>
  return Boolean(archivedAt)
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
    cookies: {
      session_token: {
        attributes: {
          sameSite: "None",
          httpOnly: true,
          secure: true,
        },
      },
    },
  },

  databaseHooks: {
    session: {
      create: {
        // Refuse la connexion d'un compte archivé ou suspendu. La suspension se lit dans la table
        // `employee_suspensions` (sans fin, ou fin pas atteinte) : rien à lever à l'échéance, la
        // connexion rouvre d'elle-même.
        before: async (session, ctx) => {
          if (!ctx) return
          const user = await ctx.context.internalAdapter.findUserById(
            session.userId
          )
          if (!user) return false
          if (isArchived(user)) {
            throw new APIError("FORBIDDEN", {
              message: AUTH_ERROR.accountArchived,
            })
          }
          if (await hasActiveSuspension(user.id)) {
            throw new APIError("FORBIDDEN", {
              message: AUTH_ERROR.accountBlocked,
            })
          }
        },
        // La connexion s'écrit dans le journal d'audit, sans session (elle vient de s'ouvrir). `accounts/services` est chargé à
        // l'appel : ses repositories importent ce fichier, un import statique ferait un cycle de modules. `recordSignIn` ne lève jamais ;
        // le `try` couvre le chargement : une connexion n'échoue pas parce que le journal n'a pas pu s'écrire.
        after: async (session) => {
          try {
            const { AccountsServicesImpl } =
              await import("@/features/accounts/services")
            await AccountsServicesImpl.recordSignIn(session.userId)
          } catch (error) {
            console.error("[audit] Connexion non journalisée.", error)
          }
        },
      },
    },
  },

  // `/token` du plugin jwt est remplacé par celui du serveur d'autorisation MCP (`/oauth2/token`).
  disabledPaths: ["/token"],

  plugins: [
    // Signe les jetons d'accès OAuth des assistants IA (clés publiées sur `/api/auth/jwks`).
    jwt({ disableSettingJwtHeader: true }),
    // Serveur d'autorisation OAuth 2.1 des clients MCP (Claude, ChatGPT…) : ils se connectent avec le compte
    // de l'employé, par la page de connexion, puis la page d'autorisation.
    mcp({
      loginPage: APP_PAGES.signIn.path,
      consentPage: APP_PAGES.consent.path,
      resource: MCP_RESOURCE,
    }),
    // Les clients MCP s'identifient par une adresse (Client ID Metadata Document) : pas d'inscription préalable.
    cimd({
      fetchClientMetadataResource,
      metadataProfile: "mcp-2026-07-28",
    }),
    // nextCookies doit rester le dernier plugin.
    nextCookies(),
  ],
})

export type AuthSession = typeof auth.$Infer.Session
