import type { McpServer } from "@modelcontextprotocol/server"

export type ToolResult = {
  isError?: boolean
  content: { type: string; text: string }[]
}

type ToolConfig = {
  description?: string
  annotations?: {
    readOnlyHint?: boolean
    destructiveHint?: boolean
    idempotentHint?: boolean
  }
  inputSchema?: { safeParse: (input: unknown) => { success: boolean } }
}

type ToolHandler = (input: Record<string, unknown>) => Promise<ToolResult>

// Un faux serveur qui garde la déclaration de l'outil : on appelle le handler comme le ferait le SDK (l'entrée a déjà
// passé le schéma, `inputSchema.safeParse` sert à le vérifier à part).
export function declaredTool(register: (server: McpServer) => void) {
  let config: ToolConfig = {}
  let name = ""
  let handler: ToolHandler = async () => {
    throw new Error("outil non déclaré")
  }
  const server = {
    registerTool: (toolName: string, cfg: ToolConfig, run: ToolHandler) => {
      name = toolName
      config = cfg
      handler = run
    },
  } as unknown as McpServer
  register(server)
  return { name, config, handler }
}

// Le JSON que l'outil rend en texte.
export function jsonOf(result: ToolResult) {
  return JSON.parse(result.content[0].text)
}
