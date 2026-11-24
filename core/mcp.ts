// Le serveur MCP : les assistants IA (Claude, ChatGPT…) lisent les données de l'agence par cette adresse.
// Une seule constante partagée par l'auth (identifiant de la ressource protégée) et la route.
export const MCP_ENDPOINT_PATH = "/api/mcp"

// L'identité (`azp`) des jetons qu'un employé génère lui-même dans Mon profil : ni un client OAuth enregistré, ni celui du développement
// (`database/dev/mcp-dev.ts`). `requireMcpAuth` n'exige que sa présence ; le journal ne garde ni le jeton ni cette valeur.
export const MCP_PERSONAL_TOKEN_CLIENT_ID = "dynasty8-personal-token"
