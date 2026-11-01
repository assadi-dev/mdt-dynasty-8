import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { expect, test } from "vitest"

import { DashboardPageClient } from "../components/dashboard-page-client"

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <DashboardPageClient />
    </QueryClientProvider>
  )
}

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
    name: "Chiffre d'affaires en $",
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

test("les annonces : la pastille des nouvelles, puis chaque annonce avec son ancienneté", async () => {
  renderPage()

  const card = screen.getByRole("region", { name: "Annonces" })
  expect(await within(card).findByText("2 nouvelles")).toBeInTheDocument()
  expect(within(card).getByText("Distribution des menus")).toBeInTheDocument()
  expect(
    within(card).getByText(
      "Tout les contrats ne payent pas, pensez à la compta."
    )
  ).toBeInTheDocument()
  expect(within(card).getByText("il y a 4 mois")).toBeInTheDocument()
  expect(within(card).getByText("Rappel pointeuse")).toBeInTheDocument()
  expect(within(card).getByText("il y a 14 j")).toBeInTheDocument()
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
