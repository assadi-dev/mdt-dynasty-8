// Textes de la page d'autorisation : un assistant IA (Claude, ChatGPT…) demande à lire les données de l'agence
// au nom de l'employé connecté.
export const CONSENT = {
  title: "Autoriser l'accès",
  unknownClient: "Une application",
  description: (client: string) =>
    `${client} demande l'accès à votre compte Dynasty 8.`,
  intro: "Cette application pourra :",
  // Les accès standard d'OAuth que le client demande ; un accès inconnu s'affiche tel que demandé.
  scopes: {
    openid: "Vous identifier",
    profile: "Lire votre nom",
    email: "Lire votre adresse e-mail",
    offline_access: "Rester connectée à votre compte sans vous le redemander",
  } as Record<string, string>,
  // Ce que l'accès donne vraiment : les outils du serveur MCP, en lecture seule.
  data: "Lire les clients et les transactions de l'agence que votre rôle vous permet de voir. Aucune modification n'est possible.",
  // Le compte n'a pas `mcp:read` : il n'a rien à autoriser.
  forbidden:
    "Votre rôle ne donne pas accès aux assistants IA. Demandez à un administrateur de lui accorder la permission « MCP ».",
  button: {
    allow: "Autoriser",
    deny: "Refuser",
    back: "Revenir à l'application",
  },
  error: {
    title: "Réponse impossible",
  },
} as const
