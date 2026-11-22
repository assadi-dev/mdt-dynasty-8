import { fireEvent, render, screen, within } from "@testing-library/react"
import { expect, test, vi } from "vitest"

import {
  AuditLogFeed,
  feedItemTitle,
  type AuditLogFeedItem,
} from "../audit-log-feed"
import { categoryMetaOf, isDeletion, isRestoration } from "../audit-log-meta"

const NOW = new Date(2026, 9, 17, 12, 0, 0)

function item(
  id: string,
  overrides: Partial<AuditLogFeedItem> = {}
): AuditLogFeedItem {
  return {
    id,
    createdAt: new Date(2026, 9, 17, 11, 20),
    action: "client.updated",
    category: "client",
    title: "Client modifié",
    target: { label: "Malick Drake" },
    summary: null,
    commercialMode: null,
    amount: null,
    ...overrides,
  }
}

test("regroupe les lignes par jour, le plus récent d'abord", () => {
  render(
    <AuditLogFeed
      now={NOW}
      items={[
        item("a"),
        item("b", { createdAt: new Date(2026, 9, 16, 17, 48) }),
      ]}
    />
  )
  expect(
    screen.getByRole("heading", { name: "Aujourd'hui" })
  ).toBeInTheDocument()
  expect(screen.getByRole("heading", { name: "Hier" })).toBeInTheDocument()
  expect(screen.getAllByRole("listitem")).toHaveLength(2)
})

test("le titre et la cible, telle qu'elle était à l'instant de l'action", () => {
  render(
    <AuditLogFeed
      now={NOW}
      items={[
        item("a"),
        item("b", { title: "Connexion", target: { label: null } }),
      ]}
    />
  )
  expect(screen.getByText("Client modifié — Malick Drake")).toBeInTheDocument()
  expect(screen.getByText("Connexion")).toBeInTheDocument()
  expect(feedItemTitle(item("a"))).toBe("Client modifié — Malick Drake")
})

test("le résumé d'une modification est affiché sous le titre", () => {
  render(
    <AuditLogFeed
      now={NOW}
      items={[item("a", { summary: "Prénom, Téléphone" })]}
    />
  )
  expect(screen.getByText("Prénom, Téléphone")).toBeInTheDocument()
})

test("le montant d'une vente, le loyer par jour, rien sans montant", () => {
  render(
    <AuditLogFeed
      now={NOW}
      items={[
        item("a", { amount: 1_250_000, commercialMode: "sale" }),
        item("b", { amount: 60, commercialMode: "rental" }),
        item("c"),
      ]}
    />
  )
  expect(screen.getByText(/1\s250\s000\s\$$/)).toBeInTheDocument()
  expect(screen.getByText(/60\s\$\s\/\sjour/)).toBeInTheDocument()
  expect(screen.getAllByText(/\$/)).toHaveLength(2)
})

test("l'auteur n'apparaît que sur demande (page admin) : « Mes activités » n'est que soi", () => {
  const author = { firstName: "Éva", lastName: "Stone", photoUrl: null }
  const { rerender } = render(
    <AuditLogFeed now={NOW} items={[item("a", { author })]} />
  )
  expect(screen.queryByText("Éva Stone")).not.toBeInTheDocument()

  rerender(
    <AuditLogFeed now={NOW} showAuthor items={[item("a", { author })]} />
  )
  expect(screen.getByText("Éva Stone")).toBeInTheDocument()
})

test("une action sans employé n'a pas d'auteur à montrer", () => {
  render(
    <AuditLogFeed now={NOW} showAuthor items={[item("a", { author: null })]} />
  )
  expect(screen.getByText("Client modifié — Malick Drake")).toBeInTheDocument()
})

test("une ligne qui s'ouvre devient un bouton qui rend la ligne choisie", () => {
  const onSelect = vi.fn()
  const row = item("a")
  render(<AuditLogFeed now={NOW} onSelect={onSelect} items={[row]} />)
  const button = within(screen.getByRole("listitem")).getByRole("button")
  fireEvent.click(button)
  expect(onSelect).toHaveBeenCalledWith(row)
})

test("sans `onSelect`, aucune ligne n'est un bouton", () => {
  render(<AuditLogFeed now={NOW} items={[item("a")]} />)
  expect(screen.queryByRole("button")).not.toBeInTheDocument()
})

test("la catégorie : son libellé et son ton ; une catégorie inconnue ne casse pas le fil", () => {
  expect(categoryMetaOf("sale")).toMatchObject({
    label: "Ventes",
    business: true,
  })
  expect(categoryMetaOf("account")).toMatchObject({
    label: "Compte",
    business: false,
  })
  expect(categoryMetaOf("team").label).toBe("Équipe")
  expect(categoryMetaOf("security")).toMatchObject({
    label: "Sécurité",
    business: false,
  })
  expect(categoryMetaOf("settings")).toMatchObject({
    label: "Paramètres",
    business: false,
  })
  expect(categoryMetaOf("agency").label).toBe("Agence")
  expect(categoryMetaOf("private")).toMatchObject({
    label: "Privé",
    business: false,
  })
  expect(categoryMetaOf("inconnue")).toMatchObject({
    label: "Autre",
    business: false,
  })
  render(
    <AuditLogFeed now={NOW} items={[item("a", { category: "inconnue" })]} />
  )
  expect(screen.getByRole("listitem")).toBeInTheDocument()
})

test("suppression et restauration se lisent sur la clé de l'action", () => {
  expect(isDeletion("client.deleted")).toBe(true)
  expect(isDeletion("client.updated")).toBe(false)
  expect(isRestoration("property.restored")).toBe(true)
  expect(isRestoration("property.deleted")).toBe(false)
})
