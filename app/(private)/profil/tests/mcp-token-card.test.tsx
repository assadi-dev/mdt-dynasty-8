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
import {
  MCP_TOKEN_HOURS,
  MCP_TOKEN_HOURS_DEFAULT,
  MCP_TOKEN_NEVER_HOURS,
} from "@/features/mcp/dto/schema"

const createMcpTokenApi = vi.hoisted(() => vi.fn())
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
const writeText = vi.hoisted(() => vi.fn())

vi.mock("../services/mcp-token.api", () => ({ createMcpTokenApi }))
vi.mock("@/lib/toaster", () => ({ toast }))

import { McpTokenCard } from "../components/mcp/mcp-token-card"

const TOKEN = "eyJhbGciOi.charge-utile.signature"
const URL = "https://dynasty8.test/api/mcp"
const EXPIRES_AT = new Date("2026-11-25T08:30:00.000Z")

function renderCard(canWrite?: boolean) {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <McpTokenCard url={URL} canWrite={canWrite} />
    </QueryClientProvider>
  )
}

const generateButton = () =>
  screen.getByRole("button", { name: MCP_TOKEN.button.generate })

// Choisit une durée dans la liste. Base UI n'accepte un clic que précédé de l'appui sur l'option.
async function choose(label: string) {
  fireEvent.click(
    screen.getByRole("combobox", { name: MCP_TOKEN.duration.label })
  )
  const option = await screen.findByRole("option", { name: label })
  fireEvent.pointerDown(option)
  fireEvent.click(option)
}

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
  test("sans droit d'écriture, elle annonce un accès sans modification", () => {
    renderCard()
    expect(screen.getByText(MCP_TOKEN.description.read)).toBeInTheDocument()
  })

  test("avec le droit d'écriture, elle annonce le changement de statut", () => {
    renderCard(true)
    expect(screen.getByText(MCP_TOKEN.description.write)).toBeInTheDocument()
    expect(
      screen.queryByText(MCP_TOKEN.description.read)
    ).not.toBeInTheDocument()
  })

  test("annonce 8 heures par défaut et n'affiche aucun jeton avant d'en générer un", () => {
    renderCard()
    expect(screen.getByText(MCP_TOKEN.title)).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: MCP_TOKEN.duration.label })
    ).toHaveTextContent("8 heures")
    expect(screen.queryByText(TOKEN)).not.toBeInTheDocument()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  test("affiche l'adresse du serveur MCP avant toute génération, dans un groupe nommé", () => {
    renderCard()
    const group = screen.getByRole("group", {
      name: MCP_TOKEN.endpoint.label,
    })
    expect(within(group).getByText(URL)).toBeInTheDocument()
    expect(screen.getByText(MCP_TOKEN.endpoint.hint)).toBeInTheDocument()
  })

  test("« Copier l'adresse » met l'adresse dans le presse-papiers, sans générer de jeton", async () => {
    renderCard()
    fireEvent.click(screen.getByRole("button", { name: MCP_TOKEN.copy.url }))

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(URL))
    expect(toast.success).toHaveBeenCalledWith({
      title: MCP_TOKEN.copy.urlCopied,
    })
    expect(createMcpTokenApi).not.toHaveBeenCalled()
  })

  test("l'adresse reste affichée après la génération, et « Masquer » ne l'efface pas", async () => {
    renderCard()
    fireEvent.click(generateButton())
    await screen.findByText(TOKEN)
    expect(screen.getByText(URL)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: MCP_TOKEN.button.hide }))
    await waitFor(() =>
      expect(screen.queryByText(TOKEN)).not.toBeInTheDocument()
    )
    expect(screen.getByText(URL)).toBeInTheDocument()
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

  test("la liste propose exactement les durées acceptées par le serveur, 8 heures par défaut", () => {
    expect(MCP_TOKEN.duration.options.map((o) => Number(o.value))).toEqual([
      ...MCP_TOKEN_HOURS,
    ])
    expect(Number(MCP_TOKEN.duration.default)).toBe(MCP_TOKEN_HOURS_DEFAULT)
    expect(Number(MCP_TOKEN.duration.never)).toBe(MCP_TOKEN_NEVER_HOURS)
    expect(MCP_TOKEN.duration.options.map((o) => o.label)).toEqual([
      "1 heure",
      "8 heures",
      "24 heures",
      "30 jours",
      "6 mois",
      "12 mois",
      "Jamais",
    ])
  })

  test.each([
    ["1 heure", 1],
    ["24 heures", 24],
    ["30 jours", 720],
    ["6 mois", 4320],
    ["12 mois", 8760],
    ["Jamais", 87600],
  ])("la durée « %s » part dans la demande (%i h)", async (label, hours) => {
    renderCard()
    await choose(label)
    fireEvent.click(generateButton())

    await waitFor(() =>
      expect(createMcpTokenApi).toHaveBeenCalledWith({ hours })
    )
  })

  test("« Jamais » avertit avant de générer ; les autres durées gardent le conseil ordinaire", async () => {
    renderCard()
    expect(screen.getByText(MCP_TOKEN.duration.hint)).toBeInTheDocument()
    expect(
      screen.queryByText(MCP_TOKEN.duration.hintNever)
    ).not.toBeInTheDocument()

    await choose("Jamais")
    expect(screen.getByText(MCP_TOKEN.duration.hintNever)).toBeInTheDocument()
    expect(screen.queryByText(MCP_TOKEN.duration.hint)).not.toBeInTheDocument()

    await choose("6 mois")
    expect(screen.getByText(MCP_TOKEN.duration.hint)).toBeInTheDocument()
  })

  test("un jeton « Jamais » le dit, et la ligne ne change pas si la liste change ensuite", async () => {
    renderCard()
    await choose("Jamais")
    fireEvent.click(generateButton())
    const result = await screen.findByRole("status", {
      name: MCP_TOKEN.result.title,
    })
    expect(
      within(result).getByText(/Sans expiration choisie/)
    ).toBeInTheDocument()
    expect(
      within(result).queryByText(/^Valable jusqu'au/)
    ).not.toBeInTheDocument()

    await choose("1 heure")
    expect(
      within(result).getByText(/Sans expiration choisie/)
    ).toBeInTheDocument()
  })

  test("un jeton à durée limitée annonce sa date de fin, pas « sans expiration »", async () => {
    renderCard()
    await choose("30 jours")
    fireEvent.click(generateButton())
    const result = await screen.findByRole("status", {
      name: MCP_TOKEN.result.title,
    })
    expect(within(result).getByText(/^Valable jusqu'au/)).toBeInTheDocument()
    expect(
      within(result).queryByText(/Sans expiration choisie/)
    ).not.toBeInTheDocument()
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

  test("le jeton ne survit pas à la carte : démontée puis remontée, elle repart à zéro", async () => {
    const client = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    })
    const view = render(
      <QueryClientProvider client={client}>
        <McpTokenCard url={URL} />
      </QueryClientProvider>
    )
    fireEvent.click(generateButton())
    await screen.findByText(TOKEN)

    // Quitter l'onglet MCP démonte la carte.
    view.unmount()
    render(
      <QueryClientProvider client={client}>
        <McpTokenCard url={URL} />
      </QueryClientProvider>
    )
    expect(screen.queryByText(TOKEN)).not.toBeInTheDocument()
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
