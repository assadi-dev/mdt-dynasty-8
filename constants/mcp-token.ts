// Textes de la carte « Jeton MCP » de Mon profil › Préférences : l'employé génère un jeton d'accès à son nom, pour un client MCP
// (Claude Code, MCP Inspector…). Le toast d'erreur part du hook (`use-mcp-token-mutation.ts`).
export const MCP_TOKEN = {
  title: "Jeton MCP",
  description:
    "Un accès à votre compte pour un assistant IA (Claude Code, MCP Inspector…). Il lit les clients et les transactions avec les droits de votre rôle, sans rien modifier.",
  duration: {
    label: "Durée de validité",
    // Les trois durées de `MCP_TOKEN_HOURS` (`features/mcp/dto/schema.ts`) : la valeur est le nombre d'heures.
    options: [
      { value: "1", label: "1 heure" },
      { value: "8", label: "8 heures" },
      { value: "24", label: "24 heures" },
    ],
    default: "8",
    hint: "Un jeton ne s'annule pas avant son expiration : choisissez la durée la plus courte qui vous suffit.",
  },
  button: {
    generate: "Générer un jeton",
    generating: "Génération…",
    hide: "Masquer le jeton",
  },
  result: {
    title: "Votre jeton",
    token: "Jeton d'accès",
    validUntil: (date: string) => `Valable jusqu'au ${date}.`,
    warning:
      "Il n'est affiché qu'une seule fois. Il donne accès à vos données avec les droits de votre rôle : ne le partagez pas et ne l'enregistrez pas dans un fichier suivi par git.",
  },
  copy: {
    token: "Copier le jeton",
    command: "Copier la commande Claude Code",
    tokenCopied: "Jeton copié.",
    commandCopied: "Commande copiée.",
    failed: "Copie impossible.",
  },
  error: {
    create: "Impossible de générer le jeton.",
  },
} as const

// La commande qui ajoute le serveur à Claude Code, jeton compris : elle ne s'affiche pas, elle se copie.
export const mcpAddCommand = (url: string, token: string) =>
  `claude mcp add --transport http dynasty8 ${url} --header "Authorization: Bearer ${token}"`
