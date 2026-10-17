import { render, screen, within } from "@testing-library/react"
import { expect, test } from "vitest"

import { Breadcrumb } from "../breadcrumb"

test("affiche les niveaux dans une navigation « Fil d'Ariane »", () => {
  render(
    <Breadcrumb
      items={[
        { label: "Tableau de bord", href: "/dashboard" },
        { label: "Trombinoscope" },
      ]}
    />
  )
  const nav = screen.getByRole("navigation", { name: "Fil d'Ariane" })
  expect(within(nav).getAllByRole("listitem", { hidden: true })).toHaveLength(3)
  expect(
    within(nav).getByRole("link", { name: "Tableau de bord" })
  ).toHaveAttribute("href", "/dashboard")
})

test("le dernier niveau est la page courante et n'est pas un lien", () => {
  render(
    <Breadcrumb
      items={[
        { label: "Administration", href: "/dashboard/admin" },
        { label: "Comptes", href: "/dashboard/comptes" },
      ]}
    />
  )
  const current = screen.getByText("Comptes")
  expect(current).toHaveAttribute("aria-current", "page")
  expect(screen.queryByRole("link", { name: "Comptes" })).toBeNull()
})

test("un niveau parent sans href est une simple étiquette", () => {
  render(
    <Breadcrumb items={[{ label: "Administration" }, { label: "Comptes" }]} />
  )
  expect(screen.getByText("Administration")).toBeInTheDocument()
  expect(screen.queryByRole("link")).toBeNull()
})

test("sans niveau, ne rend rien", () => {
  const { container } = render(<Breadcrumb items={[]} />)
  expect(container).toBeEmptyDOMElement()
})
