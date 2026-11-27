// Textes de la carte « Jeton MCP » de Mon profil › MCP : l'employé génère un jeton d'accès à son nom, pour un client MCP
// (Claude Code, MCP Inspector…). Le toast d'erreur part du hook (`use-mcp-token-mutation.ts`).
export const MCP_TOKEN = {
  title: "Jeton MCP",
  // Selon que le rôle permet à l'assistant d'écrire (`mcp:write` et `transaction:update`) ou non.
  description: {
    read: "Un accès à votre compte pour un assistant IA (Claude Code, MCP Inspector…). Il lit les clients, les transactions et les employés avec les droits de votre rôle, sans rien modifier.",
    write:
      "Un accès à votre compte pour un assistant IA (Claude Code, MCP Inspector…). Avec les droits de votre rôle, il lit les clients, les transactions et les employés, et peut changer le statut des locations et ventes.",
  },
  // L'adresse du serveur MCP (`McpServicesImpl.endpointUrl`), toujours visible : c'est elle, avec le jeton, qu'on donne à l'assistant.
  endpoint: {
    label: "Adresse du serveur MCP",
    hint: "À renseigner dans votre assistant IA, avec le jeton.",
  },
  duration: {
    label: "Durée de validité",
    // Les durées de `MCP_TOKEN_HOURS` (`features/mcp/dto/schema.ts`) : la valeur est le nombre d'heures (un test garde les deux listes
    // d'accord). 6 mois = 180 jours, 12 mois = 365 jours.
    options: [
      { value: "1", label: "1 heure" },
      { value: "8", label: "8 heures" },
      { value: "24", label: "24 heures" },
      { value: "720", label: "30 jours" },
      { value: "4320", label: "6 mois" },
      { value: "8760", label: "12 mois" },
      { value: "87600", label: "Jamais" },
    ],
    default: "8",
    // « Jamais » : la valeur de `MCP_TOKEN_NEVER_HOURS`.
    never: "87600",
    hint: "Un jeton ne s'annule pas avant son expiration : choisissez la durée la plus courte qui vous suffit.",
    hintNever:
      "« Jamais » donne un jeton valable 10 ans, tant que votre compte est actif. Il ne peut pas être annulé : à réserver à un poste de confiance.",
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
    neverExpires: (date: string) =>
      `Sans expiration choisie : valable jusqu'au ${date} (10 ans).`,
    warning:
      "Il n'est affiché qu'une seule fois. Il donne accès à vos données avec les droits de votre rôle : ne le partagez pas et ne l'enregistrez pas dans un fichier suivi par git.",
  },
  copy: {
    url: "Copier l'adresse",
    token: "Copier le jeton",
    command: "Copier la commande Claude Code",
    urlCopied: "Adresse copiée.",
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
