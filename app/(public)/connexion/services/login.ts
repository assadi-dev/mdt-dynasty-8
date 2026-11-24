import { authClient } from "@/lib/auth-client"
import { ROUTES } from "@/lib/routes"

import type { LoginResult, LoginValues } from "../types/login"

const RATE_LIMITED_STATUS = 429

// Codes renvoyés par Better Auth (`INVALID_EMAIL_OR_PASSWORD`) et par le hook de création
// de session de `lib/auth.ts` (`AUTH_ERROR`). Importer `AUTH_ERROR` ici embarquerait le
// serveur d'auth dans le bundle navigateur : on reprend les valeurs.
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email ou mot de passe incorrect.",
  ACCOUNT_BLOCKED: "Ce compte est bloqué. Contactez un responsable.",
  ACCOUNT_ARCHIVED: "Ce compte n'existe plus.",
}

const DEFAULT_ERROR_MESSAGE = "Connexion impossible. Réessayez dans un instant."
const RATE_LIMIT_MESSAGE =
  "Trop de tentatives. Patientez une minute avant de réessayer."

type AuthError = { code?: string; message?: string; status?: number }

export function loginErrorMessage(error: AuthError): string {
  if (error.status === RATE_LIMITED_STATUS) return RATE_LIMIT_MESSAGE
  const key = error.code ?? error.message
  return (key && ERROR_MESSAGES[key]) || DEFAULT_ERROR_MESSAGE
}

// `callbackUrl` vient de l'URL : on n'accepte qu'un chemin de ce site. Les formes
// `//hote`, `/\hote` et `https://…` sont refusées (redirection ouverte).
export function resolveCallbackUrl(callbackUrl: string | undefined): string {
  if (!callbackUrl || !/^\/(?![/\\])/.test(callbackUrl)) {
    return ROUTES.backOffice
  }
  return callbackUrl
}

// Connexion ouverte par un assistant IA (serveur MCP) : une fois la session créée, le serveur d'autorisation
// répond `{ redirect: true, url }`, l'adresse suivante (la page d'autorisation, ou le retour à l'assistant).
// Une connexion ordinaire n'a ni `redirect` ni `url` : on part alors vers `callbackUrl`.
export function oauthContinuationUrl(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null) return undefined
  const { redirect, url } = data as { redirect?: unknown; url?: unknown }
  return redirect === true && typeof url === "string" && url ? url : undefined
}

export async function signInWithEmail(
  values: LoginValues,
  callbackUrl: string | undefined
): Promise<LoginResult> {
  try {
    const { data, error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
      rememberMe: values.rememberMe,
    })
    if (error) return { ok: false, message: loginErrorMessage(error) }

    return {
      ok: true,
      redirectTo: oauthContinuationUrl(data) ?? resolveCallbackUrl(callbackUrl),
    }
  } catch {
    // Réseau coupé : le client Better Auth lève au lieu de renvoyer `error`.
    return { ok: false, message: DEFAULT_ERROR_MESSAGE }
  }
}
