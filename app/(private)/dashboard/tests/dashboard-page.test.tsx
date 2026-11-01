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
