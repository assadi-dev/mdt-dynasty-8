import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { MCP_TOKEN, mcpAddCommand } from "@/constants/mcp-token"

const createMcpTokenApi = vi.hoisted(() => vi.fn())
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
const writeText = vi.hoisted(() => vi.fn())

vi.mock("../services/mcp-token.api", () => ({ createMcpTokenApi }))
vi.mock("@/lib/toaster", () => ({ toast }))

import { McpTokenCard } from "../components/preferences/mcp-token-card"

const TOKEN = "eyJhbGciOi.charge-utile.signature"
const URL = "https://dynasty8.test/api/mcp"
const EXPIRES_AT = new Date("2026-11-25T08:30:00.000Z")

function renderCard() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <McpTokenCard />
    </QueryClientProvider>
  )
}

const generateButton = () =>
  screen.getByRole("button", { name: MCP_TOKEN.button.generate })

beforeEach(() => {
  vi.resetAllMocks()
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  })
  writeText.mockResolvedValue(undefined)
  createMcpTokenApi.mockResolvedValue({
    token: TOKEN,
    expiresAt: EXPIRES_AT,
    url: URL,
  })
})

describe("carte « Jeton MCP »", () => {
  test("annonce 8 heures par défaut et n'affiche aucun jeton avant d'en générer un", () => {
    renderCard()
    expect(screen.getByText(MCP_TOKEN.title)).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: MCP_TOKEN.duration.label })
    ).toHaveTextContent("8 heures")
    expect(screen.queryByText(TOKEN)).not.toBeInTheDocument()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  test("« Générer un jeton » demande 8 heures par défaut et montre le jeton, sa validité et l'avertissement", async () => {
    renderCard()
    fireEvent.click(generateButton())

    const result = await screen.findByRole("status", {
      name: MCP_TOKEN.result.title,
    })
    expect(createMcpTokenApi).toHaveBeenCalledWith({ hours: 8 })
    expect(within(result).getByText(TOKEN)).toBeInTheDocument()
    expect(within(result).getByText(/Valable jusqu'au/)).toBeInTheDocument()
    expect(
      within(result).getByText(MCP_TOKEN.result.warning)
    ).toBeInTheDocument()
  })

  test("la durée choisie part dans la demande", async () => {
    renderCard()
    fireEvent.click(
      screen.getByRole("combobox", { name: MCP_TOKEN.duration.label })
    )
    // Base UI n'accepte un clic que précédé de l'appui sur l'option.
    const option = await screen.findByRole("option", { name: "24 heures" })
    fireEvent.pointerDown(option)
    fireEvent.click(option)
    fireEvent.click(generateButton())

    await waitFor(() =>
      expect(createMcpTokenApi).toHaveBeenCalledWith({ hours: 24 })
    )
  })

  test("pendant la génération, le bouton et la liste sont bloqués", async () => {
    createMcpTokenApi.mockReturnValue(new Promise(() => {}))
    renderCard()
    fireEvent.click(generateButton())

    const pending = await screen.findByRole("button", {
      name: MCP_TOKEN.button.generating,
    })
    expect(pending).toBeDisabled()
    expect(
      screen.getByRole("combobox", { name: MCP_TOKEN.duration.label })
    ).toBeDisabled()
  })

  test("copie le jeton, puis la commande Claude Code avec le jeton et l'adresse du serveur", async () => {
    renderCard()
    fireEvent.click(generateButton())
    await screen.findByRole("status", { name: MCP_TOKEN.result.title })

    fireEvent.click(screen.getByRole("button", { name: MCP_TOKEN.copy.token }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(TOKEN))
    expect(toast.success).toHaveBeenCalledWith({
      title: MCP_TOKEN.copy.tokenCopied,
    })

    fireEvent.click(
      screen.getByRole("button", { name: MCP_TOKEN.copy.command })
    )
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(mcpAddCommand(URL, TOKEN))
    )
    expect(mcpAddCommand(URL, TOKEN)).toBe(
      `claude mcp add --transport http dynasty8 ${URL} --header "Authorization: Bearer ${TOKEN}"`
    )
  })

  test("« Masquer le jeton » l'efface de l'écran : il ne se relit plus", async () => {
    renderCard()
    fireEvent.click(generateButton())
    await screen.findByText(TOKEN)

    fireEvent.click(screen.getByRole("button", { name: MCP_TOKEN.button.hide }))
    await waitFor(() =>
      expect(screen.queryByText(TOKEN)).not.toBeInTheDocument()
    )
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  test("un échec : toast d'erreur, aucun jeton affiché", async () => {
    createMcpTokenApi.mockRejectedValue(new Error("panne"))
    renderCard()
    fireEvent.click(generateButton())

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.objectContaining({ title: MCP_TOKEN.error.create })
      )
    )
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(generateButton()).toBeEnabled()
  })
})
