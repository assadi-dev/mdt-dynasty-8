import { render, screen, waitFor } from "@testing-library/react"
import { expect, test } from "vitest"

import { Reveal, RevealItem } from "../reveal"

test("un élément hors de tout Reveal s'affiche tel quel, sans être masqué", () => {
  render(<RevealItem>contenu</RevealItem>)
  expect(screen.getByText("contenu")).toBeVisible()
})

test("la cascade démarre masquée puis révèle la racine et ses éléments", async () => {
  render(
    <Reveal>
      <RevealItem>premier</RevealItem>
      <RevealItem>
        <RevealItem>imbriqué</RevealItem>
      </RevealItem>
    </Reveal>
  )
  // Les éléments imbriqués suivent aussi, à travers les niveaux intermédiaires.
  await waitFor(() => expect(screen.getByText("premier")).toBeVisible())
  await waitFor(() => expect(screen.getByText("imbriqué")).toBeVisible())
})

test("`show` à faux replie la cascade sans démonter les éléments, à vrai la rejoue", async () => {
  const { rerender } = render(
    <Reveal show={false}>
      <RevealItem>élément</RevealItem>
    </Reveal>
  )
  expect(screen.getByText("élément")).toHaveStyle({ opacity: "0" })

  rerender(
    <Reveal show>
      <RevealItem>élément</RevealItem>
    </Reveal>
  )
  await waitFor(() => expect(screen.getByText("élément")).toBeVisible())
})

test("une racine « nue » reste opaque, seuls ses éléments apparaissent", async () => {
  render(
    <Reveal bare>
      <RevealItem>élément</RevealItem>
    </Reveal>
  )
  expect(screen.getByText("élément").parentElement).not.toHaveStyle({
    opacity: "0",
  })
  await waitFor(() => expect(screen.getByText("élément")).toBeVisible())
})

test("le rendu garde la balise et le nom accessible demandés", () => {
  render(
    <Reveal as="section" aria-label="Ma carte" className="carte">
      <RevealItem as="span">texte</RevealItem>
    </Reveal>
  )
  const region = screen.getByRole("region", { name: "Ma carte" })
  expect(region.tagName).toBe("SECTION")
  expect(region).toHaveClass("carte")
  expect(screen.getByText("texte").tagName).toBe("SPAN")
})
