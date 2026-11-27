import { McpTokenCard } from "./mcp-token-card"

// Onglet « MCP » : l'accès d'un assistant IA (Claude Code, MCP Inspector…) au compte de l'employé. Pour l'instant, la génération d'un
// jeton d'accès. Une seule colonne : la carte prend toute la largeur. `url` : l'adresse du serveur MCP, lue côté serveur par la page.
// `grid-cols-1` (`minmax(0, 1fr)`) et non la colonne implicite : celle-ci s'élargit à la largeur du jeton, qui ne se coupe pas, et la carte
// déborderait de l'écran.
export function McpPanel({
  url,
  canWrite,
}: {
  url: string
  canWrite: boolean
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-5">
      <McpTokenCard url={url} canWrite={canWrite} />
    </div>
  )
}
