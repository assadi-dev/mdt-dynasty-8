import { McpTokenCard } from "./mcp-token-card"

// Onglet « MCP » : l'accès d'un assistant IA (Claude Code, MCP Inspector…) au compte de l'employé. Pour l'instant, la génération d'un
// jeton d'accès. Une seule colonne : la carte prend toute la largeur. `url` : l'adresse du serveur MCP, lue côté serveur par la page.
export function McpPanel({ url }: { url: string }) {
  return (
    <div className="grid items-start gap-5">
      <McpTokenCard url={url} />
    </div>
  )
}
