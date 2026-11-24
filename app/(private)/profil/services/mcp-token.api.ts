import { readHttpError } from "@/core/http/http-errors"
import {
  McpTokenSchema,
  type CreateMcpTokenDto,
} from "@/features/mcp/dto/schema"

const ITEM_URL = "/api/v1/mcp-token"

// L'API répond 201 avec le jeton, **une seule fois** (jamais relu) : ni mock, ni cache.
export const createMcpTokenApi = async (input: CreateMcpTokenDto) => {
  const response = await fetch(ITEM_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
  })
  if (!response.ok) throw await readHttpError(response)
  return McpTokenSchema.parse(await response.json())
}
