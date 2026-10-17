// Message d'une erreur à montrer à l'utilisateur. Les refus de l'API (4xx : champ invalide,
// permission manquante, introuvable) portent un message que les services écrivent pour lui ;
// une panne serveur (5xx) ou une erreur inconnue (réseau) reste générique : aucun détail
// technique n'est affiché.
export function userFacingMessage(error: unknown): string | undefined {
  if (!(error instanceof Error) || !("code" in error)) return undefined
  const { code } = error
  return typeof code === "number" && code >= 400 && code < 500
    ? error.message
    : undefined
}
