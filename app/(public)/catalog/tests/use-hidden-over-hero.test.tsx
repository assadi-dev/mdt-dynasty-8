import { renderHook } from "@testing-library/react"
import { act } from "react"
import { beforeEach, expect, test, vi } from "vitest"

import {
  HERO_REVEAL_SCROLL,
  useHiddenOverHero,
} from "../hooks/use-hidden-over-hero"
import { scrollTo } from "./scroll-to"

// La page courante se règle par test, sans naviguer.
let pathname = "/"
vi.mock("next/navigation", () => ({ usePathname: () => pathname }))

beforeEach(() => {
  pathname = "/"
  scrollTo(0)
})

const hidden = () => renderHook(() => useHiddenOverHero())

test("le seuil est de 100 px", () => {
  expect(HERO_REVEAL_SCROLL).toBe(100)
})

test("sur le hero de l'accueil, en haut de page, les barres sont masquées", () => {
  expect(hidden().result.current).toBe(true)
})

test("à 100 px pile elles le sont encore ; au-delà de 100 px elles apparaissent", () => {
  const { result } = hidden()

  act(() => scrollTo(100))
  expect(result.current).toBe(true)

  act(() => scrollTo(101))
  expect(result.current).toBe(false)
})

test("en remontant sous le seuil, elles se masquent de nouveau : on est revenu sur le hero", () => {
  const { result } = hidden()

  act(() => scrollTo(400))
  expect(result.current).toBe(false)

  act(() => scrollTo(20))
  expect(result.current).toBe(true)
})

test("ailleurs que sur l'accueil, elles sont visibles dès le haut de page : ces pages n'ont pas de hero", () => {
  for (const path of [
    "/properties",
    "/properties/gallery-villa-aurore",
    "/decorators",
  ]) {
    pathname = path
    expect(hidden().result.current).toBe(false)
  }
})

test("quitter l'accueil les fait apparaître, sans défilement", () => {
  const { result, rerender } = hidden()
  expect(result.current).toBe(true)

  pathname = "/properties"
  rerender()

  expect(result.current).toBe(false)
})
