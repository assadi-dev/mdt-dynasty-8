import { authClient } from "@/lib/auth-client"

// Répond à la demande d'autorisation d'un assistant IA. Le serveur d'autorisation reconnaît la demande à la requête
// signée de l'adresse (`oauthProviderClient` la joint) et renvoie l'adresse suivante : le client de Better Auth y
// envoie lui-même le navigateur (retour à l'assistant), la page n'a rien à rediriger.
export async function answerConsentApi(
  accept: boolean,
  scope: string | undefined
) {
  const { error } = await authClient.$fetch("/oauth2/consent", {
    method: "POST",
    body: { accept, scope },
  })
  if (error) throw new Error(error.message ?? "Réponse impossible.")
}
