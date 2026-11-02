import { render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock("@/hooks/use-sign-out", () => ({
  useSignOut: () => ({ signOut: vi.fn(), isSigningOut: false }),
}))

import { UserMenu } from "../components/user-menu"
import type { ShellUser } from "../types/navigation"

const IMAGE = "/api/v1/media?key=photos%2Femployees%2F1760875200000.jpg"

// jsdom ne charge aucune image : le chargement (`onload` / `onerror`) est simulé, comme Base UI l'attend
// (`new window.Image()`, puis `src`).
const imageState = vi.hoisted(() => ({ outcome: "load" as "load" | "error" }))

class FakeImage {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  complete = false
  naturalWidth = 0
  crossOrigin: string | null = null
  referrerPolicy = ""
  set src(_value: string) {
    queueMicrotask(() =>
      imageState.outcome === "load" ? this.onload?.() : this.onerror?.()
    )
  }
}

const user = (photoUrl: string | null): ShellUser => ({
  name: "Dominic Weston",
  email: "dominic.weston@dynasty8.us",
  photoUrl,
  roleName: "Agent",
  permissions: [],
})

const photo = () => document.querySelector("img")

beforeEach(() => {
  imageState.outcome = "load"
  vi.stubGlobal("Image", FakeImage)
})
afterEach(() => vi.unstubAllGlobals())

describe.each(["card", "avatar"] as const)("UserMenu (%s)", (variant) => {
  test("sans photo : les initiales du nom, pas d'image", () => {
    render(<UserMenu user={user(null)} variant={variant} />)

    expect(screen.getByText("DW")).toBeInTheDocument()
    expect(photo()).not.toBeInTheDocument()
  })

  test("avec une photo (lue sur la fiche) : l'image remplace les initiales", async () => {
    render(<UserMenu user={user(IMAGE)} variant={variant} />)

    await waitFor(() => expect(photo()).toBeInTheDocument())
    expect(photo()).toHaveAttribute("src", IMAGE)
    // Décorative : le nom est déjà écrit à côté (ou porté par le menu).
    expect(photo()).toHaveAttribute("alt", "")
    expect(screen.queryByText("DW")).not.toBeInTheDocument()
  })

  test("l'avatar est entouré d'une bordure or, avec ou sans photo : il ne change pas de taille quand elle arrive", async () => {
    const { rerender } = render(
      <UserMenu user={user(null)} variant={variant} />
    )
    const avatar = () =>
      document.querySelector<HTMLElement>('[data-slot="avatar"]')!
    expect(avatar()).toHaveClass("border", "border-lux-gold/50")

    rerender(<UserMenu user={user(IMAGE)} variant={variant} />)
    await waitFor(() => expect(photo()).toBeInTheDocument())
    expect(avatar()).toHaveClass("border", "border-lux-gold/50")
  })

  test("une photo qui ne charge pas : les initiales prennent le relais", async () => {
    imageState.outcome = "error"
    render(<UserMenu user={user(IMAGE)} variant={variant} />)

    await waitFor(() => expect(screen.getByText("DW")).toBeInTheDocument())
    expect(photo()).not.toBeInTheDocument()
  })
})

test("la carte de la sidebar garde le nom et le rôle à côté de la photo", async () => {
  render(<UserMenu user={user(IMAGE)} variant="card" />)

  await waitFor(() => expect(photo()).toBeInTheDocument())
  expect(screen.getByText("Dominic Weston")).toBeInTheDocument()
  expect(screen.getByText("Agent")).toBeInTheDocument()
})

test("la photo change avec la session : une autre adresse recharge l'avatar", async () => {
  const { rerender } = render(<UserMenu user={user(null)} variant="card" />)
  expect(screen.getByText("DW")).toBeInTheDocument()

  rerender(<UserMenu user={user(IMAGE)} variant="card" />)
  await waitFor(() => expect(photo()).toHaveAttribute("src", IMAGE))

  // Photo retirée : la photo repasse à null, les initiales reviennent.
  rerender(<UserMenu user={user(null)} variant="card" />)
  await waitFor(() => expect(screen.getByText("DW")).toBeInTheDocument())
  expect(photo()).not.toBeInTheDocument()
})
