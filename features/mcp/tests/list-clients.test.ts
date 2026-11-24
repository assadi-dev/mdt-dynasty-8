// @vitest-environment node
import type { McpServer } from "@modelcontextprotocol/server"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ForbiddenError } from "@/lib/errors"
import { ClientsServicesImpl } from "@/features/clients/services"

import { registerListClientsTool } from "../tools/list-clients"

vi.mock("@/features/clients/services", () => ({
  ClientsServicesImpl: { collections: vi.fn() },
}))

const clients = vi.mocked(ClientsServicesImpl)

type ToolHandler = (input: Record<string, unknown>) => Promise<{
  isError?: boolean
  content: { type: string; text: string }[]
}>

// Un faux serveur qui garde la déclaration de l'outil : on appelle le handler comme le ferait le SDK.
function declaredTool() {
  let config: { annotations?: { readOnlyHint?: boolean } } = {}
  let handler: ToolHandler = async () => {
    throw new Error("outil non déclaré")
  }
  const server = {
    registerTool: (_name: string, cfg: typeof config, run: ToolHandler) => {
      config = cfg
      handler = run
    },
  } as unknown as McpServer
  registerListClientsTool(server)
  return { config, handler }
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("list_clients", () => {
  test("est déclaré en lecture seule", () => {
    expect(declaredTool().config.annotations?.readOnlyHint).toBe(true)
  })

  test("transmet les filtres au service avec 10 clients par page par défaut", async () => {
    clients.collections.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 10,
      pageCount: 0,
    })
    const { handler } = declaredTool()
    await handler({ search: "weston", gender: "male", isDead: false })
    expect(clients.collections).toHaveBeenCalledWith({
      pageSize: 10,
      search: "weston",
      gender: "male",
      isDead: false,
    })
  })

  test("une taille de page choisie l'emporte sur le défaut", async () => {
    clients.collections.mockResolvedValue({
      items: [],
      total: 0,
      page: 2,
      pageSize: 25,
      pageCount: 0,
    })
    const { handler } = declaredTool()
    await handler({ page: 2, pageSize: 25 })
    expect(clients.collections).toHaveBeenCalledWith({ pageSize: 25, page: 2 })
  })

  test("rend la page en JSON, dates en ISO", async () => {
    const createdAt = new Date("2026-11-01T10:00:00.000Z")
    clients.collections.mockResolvedValue({
      items: [
        {
          id: "c1",
          firstName: "Dominic",
          lastName: "Weston",
          phone: "555-0100",
          gender: "male",
          isDead: false,
          createdAt,
          updatedAt: createdAt,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
      pageCount: 1,
    })
    const { handler } = declaredTool()
    const result = await handler({})
    expect(result.isError).toBeUndefined()
    const page = JSON.parse(result.content[0].text)
    expect(page.total).toBe(1)
    expect(page.items[0]).toMatchObject({
      lastName: "Weston",
      createdAt: "2026-11-01T10:00:00.000Z",
    })
  })

  test("un refus de droits devient un résultat d'erreur lisible, pas une exception", async () => {
    clients.collections.mockRejectedValue(new ForbiddenError("client:read"))
    const { handler } = declaredTool()
    const result = await handler({})
    expect(result.isError).toBe(true)
    expect(result.content[0].text).toContain("client:read")
  })

  test("une panne reste générique : aucun détail technique", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    clients.collections.mockRejectedValue(new Error("connexion à pg refusée"))
    const { handler } = declaredTool()
    const result = await handler({})
    expect(result.isError).toBe(true)
    expect(result.content[0].text).not.toContain("pg")
  })
})
