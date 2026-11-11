import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { NuqsTestingAdapter } from "nuqs/adapters/testing"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { DashboardPageClient } from "../components/dashboard-page-client"
import { DashboardMock } from "../mocks/dashboard.mock"
import { presetPeriod } from "../services/dashboard.period"

// `searchParams` : l'URL de départ (`?from=2026-10-01&to=2026-10-31`). `lastUrl` : la dernière query string écrite.
function renderPage(searchParams = "") {
  const onUrlUpdate = vi.fn<(queryString: string) => void>()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <NuqsTestingAdapter
        hasMemory
        searchParams={searchParams}
        onUrlUpdate={({ queryString }) => onUrlUpdate(queryString)}
      >
        <DashboardPageClient />
      </NuqsTestingAdapter>
    </QueryClientProvider>
  )
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0] ?? "" }
}

// Le mercredi 18 novembre 2026, à mi-mois : « aujourd'hui » ne dépend plus du jour où l'on lance les tests (le 1er du
// mois, « ce mois-ci » et « aujourd'hui » se confondent). Seule la date est figée : les minuteries tournent.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 10, 18, 10))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const plain = (text: string | null) =>
  (text ?? "").replace(/[\u202f\u00a0]/g, " ")

test("la rangée du haut affiche le revenu total et son évolution", async () => {
  renderPage()

  const revenue = screen.getByRole("region", { name: "Revenu Total" })
  expect(
    await within(revenue).findByText(
      (_, node) => plain(node?.textContent ?? null) === "1 125 257$"
    )
  ).toBeInTheDocument()
  expect(plain(revenue.textContent)).toContain("+1,44 %")
  expect(plain(revenue.textContent)).toContain("+16 191$ depuis le 14/09/2026")
})

test("les mini indicateurs : locations, ventes, clients et semaine en cours", async () => {
  renderPage()

  const kpis = screen.getByRole("list", { name: "Indicateurs" })
  await within(kpis).findByText("12")
  const text = plain(kpis.textContent)
  expect(text).toContain("Locations")
  expect(text).toContain("1 577")
  expect(text).toContain("Ventes")
  expect(text).toContain("667")
  expect(text).toContain("+4,35 %")
  expect(text).toMatch(/Semaine \d+/)
})

const barLabels = (card: HTMLElement) =>
  within(within(card).getByRole("tabpanel"))
    .getAllByRole("listitem")
    .map((item) => item.querySelector("span")?.textContent)

test("le chiffre d'affaires du mois : les locations d'abord, les ventes sur l'autre onglet", async () => {
  renderPage()

  const card = screen.getByRole("region", {
    name: "Taux appliqué",
  })
  expect(
    within(card).getByRole("tablist", { name: "Mode de commercialisation" })
  ).toBeInTheDocument()
  expect(within(card).getByRole("tab", { name: "Locations" })).toHaveAttribute(
    "aria-selected",
    "true"
  )
  await within(card).findByText("Location LS")
  expect(barLabels(card)).toEqual([
    "Location LS",
    "Location Las Venturas",
    "Location Blaine County",
  ])

  fireEvent.click(within(card).getByRole("tab", { name: "Ventes" }))

  await waitFor(() =>
    expect(barLabels(card)).toEqual([
      "Ventes LS",
      "Ventes Las Venturas",
      "Ventes Blaine County",
    ])
  )
})

// Les lignes d'une carte (nom du secteur, total, part), dans l'ordre affiché.
const zoneRows = (card: HTMLElement) =>
  within(card)
    .getAllByRole("listitem")
    .map((item) => plain(item.textContent))

test("le chiffre d'affaires par secteur : une barre par secteur avec son total et sa part, aucun choix = tous", async () => {
  renderPage()

  const card = screen.getByRole("region", {
    name: "Chiffre d'affaires par secteur",
  })
  await within(card).findByText("Nord")
  expect(zoneRows(card)).toEqual([
    "Blaine County100 400$13 %",
    "Las Venturas0$0 %",
    "Nord398 400$53 %",
    "Sud247 350$33 %",
  ])
  expect(plain(card.textContent)).toContain(
    "Part de chaque secteur dans le chiffre d'affaires"
  )
  expect(
    within(card).getByRole("combobox", { name: "Filtrer par secteur" })
  ).toHaveTextContent("Tous les secteurs")
})

test("le filtre liste les secteurs disponibles : en cocher garde ceux-là, « Effacer » les rend tous", async () => {
  renderPage()

  const card = screen.getByRole("region", {
    name: "Chiffre d'affaires par secteur",
  })
  await within(card).findByText("Nord")
  const filter = within(card).getByRole("combobox", {
    name: "Filtrer par secteur",
  })

  fireEvent.click(filter)
  expect(
    screen.getAllByRole("option").map((option) => option.textContent)
  ).toEqual(["Blaine County", "Las Venturas", "Nord", "Sud"])

  fireEvent.click(screen.getByRole("option", { name: "Sud" }))
  await waitFor(() => expect(zoneRows(card)).toEqual(["Sud247 350$33 %"]))
  // La part reste celle du CA de tous les secteurs : la barre ne s'étire pas à 100 %.
  fireEvent.click(screen.getByRole("option", { name: "Nord" }))
  await waitFor(() =>
    expect(zoneRows(card)).toEqual(["Nord398 400$53 %", "Sud247 350$33 %"])
  )
  expect(filter).toHaveTextContent("Sud +1")

  fireEvent.click(screen.getByRole("button", { name: "Effacer" }))
  await waitFor(() => expect(zoneRows(card)).toHaveLength(4))
  expect(filter).toHaveTextContent("Tous les secteurs")
})

test("les annonces : en attendant leur page, une vidéo d'attente muette en boucle", () => {
  renderPage()

  const card = screen.getByRole("region", { name: "Annonces" })
  expect(within(card).getByText("Bientôt disponible")).toBeInTheDocument()
  const video = card.querySelector("video") as HTMLVideoElement
  expect(video).toHaveAttribute("src", "/videos/waiting.mp4")
  expect(video.muted).toBe(true)
  expect(video.autoplay).toBe(true)
  expect(video.loop).toBe(true)
  // Décorative : ni commandes, ni rôle exposé, ni arrêt au clavier.
  expect(video).not.toHaveAttribute("controls")
  expect(video).toHaveAttribute("aria-hidden", "true")
})

test("le total des ventes et locations : les deux totaux et sept jours, du lundi au dimanche", async () => {
  renderPage()

  const card = screen.getByRole("region", {
    name: "Total des Ventes et Locations",
  })
  await within(card).findByText("1 577")
  expect(plain(card.textContent)).toContain("Locations1 577")
  expect(plain(card.textContent)).toContain("Ventes12")

  const days = within(
    within(card).getByRole("list", {
      name: "Activité par jour de la semaine",
    })
  ).getAllByRole("listitem")
  expect(days.map((day) => day.textContent)).toEqual([
    "Lun",
    "Mar",
    "Mer",
    "Jeu",
    "Ven",
    "Sam",
    "Dim",
  ])
  // Les locations sont comptées à l'ouverture. Chaque jour se lit en entier pour les lecteurs d'écran ; le
  // mercredi est le jour le plus actif.
  expect(
    within(card).getByRole("button", { name: /^Locations/ })
  ).toHaveAttribute("aria-pressed", "true")
  expect(plain(days[2].getAttribute("aria-label"))).toBe(
    "Mercredi : Locations 327, Revenu 189 660$"
  )
  const bars = days.map((day) => day.querySelector<HTMLElement>("[style]"))
  expect(bars[2]?.classList.contains("bg-lux-gold")).toBe(true)
  expect(bars[2]?.style.height).toBe("100%")
  expect(bars[0]?.classList.contains("bg-lux-gold/30")).toBe(true)
  expect(bars[5]?.style.height).toBe(`${(110 / 327) * 100}%`)
})

test("le top des contributions : les vendeurs classés, leurs contrats et leur total", async () => {
  renderPage()

  const card = screen.getByRole("region", {
    name: "Top contributions des employés",
  })
  await within(card).findByText("Romy Lyons")
  const rows = within(card).getAllByRole("listitem")
  expect(rows).toHaveLength(10)
  expect(plain(rows[0].textContent)).toBe(
    "RLRomy Lyons15 locations · 0 vente12 425$"
  )
  expect(plain(rows[1].textContent)).toContain("Gadalero Makua")
  expect(plain(rows[1].textContent)).toContain("63 locations · 0 vente")
  expect(plain(rows[1].textContent)).toContain("6 360$")
  // Les barres sont des parts du premier : la sienne est pleine, celle du deuxième en est la moitié environ.
  const widths = rows.map(
    (row) => row.querySelector<HTMLElement>("[style]")?.style.width
  )
  expect(widths[0]).toBe("100%")
  expect(parseFloat(widths[1] ?? "0")).toBeCloseTo((6_360 / 12_425) * 100, 5)
})

test("les dernières opérations : le bien, le type, le total et la date", async () => {
  renderPage()

  const card = screen.getByRole("region", {
    name: "Dernières Locations et Ventes",
  })
  await within(card).findByText("Shell 4 pièces")
  expect(plain(card.textContent)).toContain("10 dernières opérations")
  const rows = within(card).getAllByRole("listitem")
  expect(rows).toHaveLength(10)
  expect(plain(rows[0].textContent)).toBe(
    "MotelLocation LS · Appartement20$19-09-2026 à 01:42"
  )
  expect(plain(rows[2].textContent)).toBe(
    "Shell 4 piècesLocation LS · Appartement150$19-09-2026 à 01:40"
  )
  // Une vente prend l'icône du bâtiment et son type de transaction.
  expect(plain(rows[4].textContent)).toBe(
    "Villa VinewoodVentes LS · Villa12 000$18-09-2026 à 19:03"
  )
})

// Les hauteurs des barres du graphique, du lundi au dimanche.
const barHeights = (card: HTMLElement) =>
  within(
    within(card).getByRole("list", { name: "Activité par jour de la semaine" })
  )
    .getAllByRole("listitem")
    .map((day) => day.querySelector<HTMLElement>("[style]")?.style.height)

test("« Locations » est compté d'abord ; « Ventes » ne garde que les ventes ; un second clic sur le mode actif revient aux deux", async () => {
  renderPage()
  const card = screen.getByRole("region", {
    name: "Total des Ventes et Locations",
  })
  await within(card).findByText("1 577")
  const rentals = within(card).getByRole("button", { name: /^Locations/ })
  const sales = within(card).getByRole("button", { name: /^Ventes/ })

  // À l'ouverture : les locations seules, 327 le mercredi, 110 le samedi (aucune vente), 142 le dimanche.
  expect(rentals).toHaveAttribute("aria-pressed", "true")
  expect(sales).toHaveAttribute("aria-pressed", "false")
  expect(plain(card.textContent)).toContain(
    "Par jour de la semaine · Locations"
  )
  expect(barHeights(card)[2]).toBe("100%")
  expect(barHeights(card)[5]).toBe(`${(110 / 327) * 100}%`)
  expect(barHeights(card)[6]).toBe(`${(142 / 327) * 100}%`)

  // Ventes seules : le vendredi (4) devient le jour le plus actif, les jours sans vente restent un trait.
  fireEvent.click(sales)
  expect(rentals).toHaveAttribute("aria-pressed", "false")
  expect(sales).toHaveAttribute("aria-pressed", "true")
  expect(plain(card.textContent)).toContain("Par jour de la semaine · Ventes")
  expect(barHeights(card)[4]).toBe("100%")
  expect(barHeights(card)[0]).toBe(`${(1 / 4) * 100}%`)
  expect(barHeights(card)[1]).toBe("2px")

  // Un second clic sur le mode actif revient aux deux : le mercredi compte 330 contrats.
  fireEvent.click(sales)
  expect(sales).toHaveAttribute("aria-pressed", "false")
  expect(rentals).toHaveAttribute("aria-pressed", "false")
  expect(barHeights(card)[2]).toBe("100%")
  expect(barHeights(card)[5]).toBe(`${(110 / 330) * 100}%`)
  expect(plain(card.textContent)).not.toContain("Par jour de la semaine ·")

  // Re-choisir « Locations » revient aux locations seules.
  fireEvent.click(rentals)
  expect(rentals).toHaveAttribute("aria-pressed", "true")
  expect(barHeights(card)[5]).toBe(`${(110 / 327) * 100}%`)
})

test("le mode choisi ne change pas les compteurs, qui restent les totaux", async () => {
  renderPage()
  const card = screen.getByRole("region", {
    name: "Total des Ventes et Locations",
  })
  await within(card).findByText("1 577")

  fireEvent.click(within(card).getByRole("button", { name: /^Ventes/ }))

  expect(
    plain(within(card).getByRole("button", { name: /^Locations/ }).textContent)
  ).toBe("Locations1 577")
  expect(
    plain(within(card).getByRole("button", { name: /^Ventes/ }).textContent)
  ).toBe("Ventes12")
})

test("le classement et les dernières opérations montrent cinq lignes et défilent pour les cinq suivantes", async () => {
  renderPage()

  for (const [name, row, gap, rowHeight] of [
    ["Top contributions des employés", "Romy Lyons", 18, 52],
    ["Dernières Locations et Ventes", "Shell 4 pièces", 8, 60],
  ] as const) {
    const card = screen.getByRole("region", { name })
    await within(card).findByText(row)
    const rows = within(card).getAllByRole("listitem")
    const zone = rows[0].parentElement?.parentElement as HTMLElement
    // Cinq lignes et quatre intervalles : la hauteur fixe de la zone.
    expect(zone.style.height).toBe(`${5 * rowHeight + 4 * gap}px`)
    expect(zone.className).toContain("overflow-y-auto")
    // Dix lignes : la zone défile, donc on peut la parcourir au clavier.
    expect(rows).toHaveLength(10)
    expect(zone).toHaveAttribute("tabindex", "0")
    expect(zone).toHaveAccessibleName(name)
  }
})

// L'infobulle d'un jour : on la fait apparaître par le focus (même ouverture que le survol).
const tooltipOf = async (card: HTMLElement, weekday: string) => {
  const day = within(card)
    .getAllByRole("listitem")
    .find((item) => item.getAttribute("aria-label")?.startsWith(weekday))
  fireEvent.focus(day as HTMLElement)
  return screen.findByText(weekday, {
    selector: "[data-slot=tooltip-content] *",
  })
}

test("l'infobulle d'une barre suit le compteur choisi : locations d'abord, puis ventes, puis les deux", async () => {
  renderPage()
  const card = screen.getByRole("region", {
    name: "Total des Ventes et Locations",
  })
  await within(card).findByText("1 577")
  const tooltip = () =>
    plain(
      document.querySelector("[data-slot=tooltip-content]")?.textContent ?? null
    )

  // À l'ouverture : « Locations » est choisi, son nombre et ce que ces locations ont rapporté (327 × 580 $).
  await tooltipOf(card, "Mercredi")
  expect(tooltip()).toBe("MercrediLocations : 327Revenu : 189 660$")

  // « Ventes » : le nombre de ventes et leur prix (3 × 17 500 $).
  fireEvent.click(within(card).getByRole("button", { name: /^Ventes/ }))
  await waitFor(() =>
    expect(tooltip()).toBe("MercrediVentes : 3Revenu : 52 500$")
  )

  // Second clic sur « Ventes » : les deux nombres, et le revenu est la somme des deux.
  fireEvent.click(within(card).getByRole("button", { name: /^Ventes/ }))
  await waitFor(() =>
    expect(tooltip()).toBe("MercrediLocations : 327Ventes : 3Revenu : 242 160$")
  )
})

// Le sélecteur de période. La requête des indicateurs part avec la période de l'URL : le mock en garde la trace.
const periodTrigger = () => screen.getByRole("button", { name: /^Période : / })
const lastKpisQuery = (spy: ReturnType<typeof vi.spyOn>) =>
  spy.mock.lastCall?.[0]

test("par défaut : la semaine en cours, dans l'URL aucun paramètre, et des compteurs « sur la période »", async () => {
  const kpis = vi.spyOn(DashboardMock, "kpis")
  const { lastUrl } = renderPage()

  expect(periodTrigger()).toHaveAccessibleName("Période : Cette semaine")
  const tiles = screen.getByRole("list", { name: "Indicateurs" })
  await within(tiles).findByText("12")
  expect(plain(tiles.textContent)).toContain("sur la période")
  // Le mercredi 18 novembre : du lundi 16 au 18.
  expect(lastKpisQuery(kpis)).toEqual({ from: "2026-11-16", to: "2026-11-18" })
  expect(lastUrl()).toBe("")
})

test("« Toute la période » (`period=all`) : tous les contrats et des compteurs « au total »", async () => {
  const kpis = vi.spyOn(DashboardMock, "kpis")
  renderPage("?period=all")

  expect(periodTrigger()).toHaveAccessibleName("Période : Toute la période")
  const tiles = screen.getByRole("list", { name: "Indicateurs" })
  await within(tiles).findByText("12")
  expect(plain(tiles.textContent)).toContain("au total")
  expect(plain(tiles.textContent)).not.toContain("sur la période")
  expect(lastKpisQuery(kpis)).toEqual({})
})

test("la période de l'URL part dans la requête, le bouton la dit et les compteurs ne sont plus « au total »", async () => {
  const kpis = vi.spyOn(DashboardMock, "kpis")
  renderPage("?from=2026-09-14&to=2026-09-30")

  expect(periodTrigger()).toHaveAccessibleName(
    "Période : 14/09/2026 – 30/09/2026"
  )
  const tiles = screen.getByRole("list", { name: "Indicateurs" })
  await within(tiles).findByText("12")
  expect(plain(tiles.textContent)).toContain("sur la période")
  expect(plain(tiles.textContent)).not.toContain("au total")
  expect(lastKpisQuery(kpis)).toEqual({ from: "2026-09-14", to: "2026-09-30" })
})

test("une seule borne dans l'URL : « Depuis le … » et une requête avec ce seul paramètre", async () => {
  const kpis = vi.spyOn(DashboardMock, "kpis")
  renderPage("?from=2026-10-01")

  expect(periodTrigger()).toHaveAccessibleName("Période : Depuis le 01/10/2026")
  await waitFor(() =>
    expect(lastKpisQuery(kpis)).toEqual({ from: "2026-10-01" })
  )
})

test("une URL modifiée à la main (jour inexistant, début après la fin) est ignorée : retour à la semaine en cours", async () => {
  const kpis = vi.spyOn(DashboardMock, "kpis")
  renderPage("?from=2026-02-31&to=abc")
  expect(periodTrigger()).toHaveAccessibleName("Période : Cette semaine")
  await waitFor(() =>
    expect(lastKpisQuery(kpis)).toEqual({
      from: "2026-11-16",
      to: "2026-11-18",
    })
  )

  cleanup()
  renderPage("?from=2026-11-10&to=2026-11-01")
  expect(periodTrigger()).toHaveAccessibleName("Période : Cette semaine")
  await waitFor(() =>
    expect(lastKpisQuery(kpis)).toEqual({
      from: "2026-11-16",
      to: "2026-11-18",
    })
  )
})

test("une période prédéfinie s'applique d'un clic : l'URL, la requête et le bouton suivent, le panneau se ferme", async () => {
  const kpis = vi.spyOn(DashboardMock, "kpis")
  const { lastUrl } = renderPage()
  const expected = presetPeriod("thisMonth", new Date())
  expect(expected).toEqual({ from: "2026-11-01", to: "2026-11-18" })

  fireEvent.click(periodTrigger())
  const presets = await screen.findByRole("group", {
    name: "Périodes prédéfinies",
  })
  expect(
    within(presets)
      .getAllByRole("button")
      .map((button) => button.textContent)
  ).toEqual([
    "Toute la période",
    "Aujourd'hui",
    "7 derniers jours",
    "30 derniers jours",
    "Cette semaine",
    "Ce mois-ci",
    "Le mois dernier",
    "Cette année",
  ])
  fireEvent.click(within(presets).getByRole("button", { name: "Ce mois-ci" }))

  await waitFor(() =>
    expect(lastUrl()).toBe(`?from=${expected.from}&to=${expected.to}`)
  )
  await waitFor(() => expect(lastKpisQuery(kpis)).toEqual(expected))
  await waitFor(() =>
    expect(periodTrigger()).toHaveAccessibleName("Période : Ce mois-ci")
  )
  expect(
    screen.queryByRole("group", { name: "Périodes prédéfinies" })
  ).not.toBeInTheDocument()
})

test("la période en cours est marquée dans la liste, et « Toute la période » l'efface de l'URL", async () => {
  const preset = presetPeriod("last7", new Date())
  const { lastUrl } = renderPage(`?from=${preset.from}&to=${preset.to}`)

  fireEvent.click(periodTrigger())
  const presets = await screen.findByRole("group", {
    name: "Périodes prédéfinies",
  })
  expect(
    within(presets).getByRole("button", { name: "7 derniers jours" })
  ).toHaveAttribute("aria-pressed", "true")
  expect(
    within(presets).getByRole("button", { name: "Toute la période" })
  ).toHaveAttribute("aria-pressed", "false")

  fireEvent.click(
    within(presets).getByRole("button", { name: "Toute la période" })
  )

  await waitFor(() => expect(lastUrl()).toBe("?period=all"))
  await waitFor(() =>
    expect(periodTrigger()).toHaveAccessibleName("Période : Toute la période")
  )
})

test("« Cette semaine » est marquée dans la liste quand l'URL ne dit rien", async () => {
  renderPage()

  fireEvent.click(periodTrigger())
  const presets = await screen.findByRole("group", {
    name: "Périodes prédéfinies",
  })
  expect(
    within(presets).getByRole("button", { name: "Cette semaine" })
  ).toHaveAttribute("aria-pressed", "true")
  expect(
    within(presets).getByRole("button", { name: "7 derniers jours" })
  ).toHaveAttribute("aria-pressed", "false")
})

test("« Cette semaine » est la période par défaut : la choisir efface l'URL", async () => {
  const kpis = vi.spyOn(DashboardMock, "kpis")
  const { lastUrl } = renderPage("?from=2026-09-14&to=2026-09-30")

  fireEvent.click(periodTrigger())
  const presets = await screen.findByRole("group", {
    name: "Périodes prédéfinies",
  })
  fireEvent.click(
    within(presets).getByRole("button", { name: "Cette semaine" })
  )

  await waitFor(() => expect(lastUrl()).toBe(""))
  await waitFor(() =>
    expect(periodTrigger()).toHaveAccessibleName("Période : Cette semaine")
  )
  await waitFor(() =>
    expect(lastKpisQuery(kpis)).toEqual({
      from: "2026-11-16",
      to: "2026-11-18",
    })
  )
})

test("« Toute la période » est marquée quand l'URL la demande", async () => {
  renderPage("?period=all")

  fireEvent.click(periodTrigger())
  const presets = await screen.findByRole("group", {
    name: "Périodes prédéfinies",
  })
  expect(
    within(presets).getByRole("button", { name: "Toute la période" })
  ).toHaveAttribute("aria-pressed", "true")
  expect(
    within(presets).getByRole("button", { name: "7 derniers jours" })
  ).toHaveAttribute("aria-pressed", "false")
})

// Un calendrier de plage : le mercredi 4 novembre 2026, il propose les jours du 1er au 4 (les suivants sont futurs).
const dayButton = (date: string) =>
  document.querySelector<HTMLButtonElement>(
    `[data-day="${date}"]`
  ) as HTMLElement

test("deux jours du calendrier puis « Appliquer » filtrent sur cette plage", async () => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 10, 4, 10))
  const kpis = vi.spyOn(DashboardMock, "kpis")
  const { lastUrl } = renderPage("?period=all")

  fireEvent.click(periodTrigger())
  const apply = await screen.findByRole("button", { name: "Appliquer" })
  // Rien de choisi : l'invite, et « Appliquer » attend.
  expect(apply).toBeDisabled()
  expect(
    screen.getByText("Choisissez le premier et le dernier jour")
  ).toBeInTheDocument()

  // Du 3 au 4 : aucune période prédéfinie (« Cette semaine » commence le lundi 2).
  fireEvent.click(dayButton("03/11/2026"))
  fireEvent.click(dayButton("04/11/2026"))
  expect(screen.getByText("03/11/2026 – 04/11/2026")).toBeInTheDocument()
  expect(apply).toBeEnabled()
  // Un brouillon : rien ne part tant que « Appliquer » n'est pas cliqué.
  expect(lastUrl()).toBe("")

  fireEvent.click(apply)

  await waitFor(() => expect(lastUrl()).toBe("?from=2026-11-03&to=2026-11-04"))
  await waitFor(() =>
    expect(lastKpisQuery(kpis)).toEqual({
      from: "2026-11-03",
      to: "2026-11-04",
    })
  )
  await waitFor(() =>
    expect(periodTrigger()).toHaveAccessibleName(
      "Période : 03/11/2026 – 04/11/2026"
    )
  )
})

test("du lundi au jour même, deux jours du calendrier valent « Cette semaine » : la période par défaut, donc l'URL reste propre", async () => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 10, 4, 10))
  const { lastUrl } = renderPage("?period=all")

  fireEvent.click(periodTrigger())
  await screen.findByRole("button", { name: "Appliquer" })
  fireEvent.click(dayButton("02/11/2026"))
  fireEvent.click(dayButton("04/11/2026"))
  fireEvent.click(screen.getByRole("button", { name: "Appliquer" }))

  await waitFor(() =>
    expect(periodTrigger()).toHaveAccessibleName("Période : Cette semaine")
  )
  expect(lastUrl()).toBe("")
})

test("un seul jour cliqué vaut ce jour-là, et les jours futurs ne se choisissent pas", async () => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(new Date(2026, 10, 4, 10))
  const { lastUrl } = renderPage("?period=all")

  fireEvent.click(periodTrigger())
  await screen.findByRole("button", { name: "Appliquer" })
  expect(dayButton("05/11/2026")).toBeDisabled()

  fireEvent.click(dayButton("03/11/2026"))
  fireEvent.click(screen.getByRole("button", { name: "Appliquer" }))

  await waitFor(() => expect(lastUrl()).toBe("?from=2026-11-03&to=2026-11-03"))
  await waitFor(() =>
    expect(periodTrigger()).toHaveAccessibleName("Période : 03/11/2026")
  )
})
