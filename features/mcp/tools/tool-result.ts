import { userFacingMessage } from "@/lib/http-error-message"

// Le résultat d'un outil : du JSON en texte (les dates en ISO), lisible par n'importe quel client MCP.
export function jsonToolResult(value: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value) }],
  }
}

// Une erreur d'outil : un résultat `isError` que le modèle lit et peut expliquer à l'utilisateur, jamais une
// réponse HTTP d'échec (le protocole a répondu). Seul le message d'un refus (4xx : permission manquante, client
// introuvable) est montré ; une panne reste générique et part dans les journaux.
export function errorToolResult(error: unknown) {
  const message = userFacingMessage(error)
  if (!message) console.error("[mcp] Erreur d'outil.", error)
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: message ?? "Une erreur est survenue côté serveur.",
      },
    ],
  }
}
