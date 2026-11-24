import { McpTokenCard } from "./mcp-token-card"

// Onglet « MCP » : l'accès d'un assistant IA (Claude Code, MCP Inspector…) au compte de l'employé. Pour l'instant, la génération d'un
// jeton d'accès. Même grille que les autres onglets : la carte prend la moitié de la largeur sur grand écran.
export function McpPanel() {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <McpTokenCard />
    </div>
  )
}
