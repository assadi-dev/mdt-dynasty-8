import { render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PersonAvatar } from "../person-avatar"
import { stubImageLoading } from "./fake-image"

const PHOTO = "/api/v1/media?key=photos%2Femployees%2F1760875200000.jpg"

const photo = () => document.querySelector("img")
const avatar = () =>
  document.querySelector<HTMLElement>('[data-slot="avatar"]')!

beforeEach(() => stubImageLoading("load"))
afterEach(() => vi.unstubAllGlobals())

describe("PersonAvatar", () => {
  test("sans photo : les initiales, pas d'image", () => {
    render(<PersonAvatar src={null} initials="DW" />)

    expect(screen.getByText("DW")).toBeInTheDocument()
    expect(photo()).not.toBeInTheDocument()
  })

  test("`src` absent (undefined) : les initiales aussi", () => {
    render(<PersonAvatar initials="DW" />)
    expect(screen.getByText("DW")).toBeInTheDocument()
  })

  test("avec une photo : l'image remplace les initiales", async () => {
    render(<PersonAvatar src={PHOTO} initials="DW" />)

    await waitFor(() => expect(photo()).toBeInTheDocument())
    expect(photo()).toHaveAttribute("src", PHOTO)
    expect(screen.queryByText("DW")).not.toBeInTheDocument()
  })

  test("une photo qui ne charge pas : les initiales prennent le relais", async () => {
    stubImageLoading("error")
    render(<PersonAvatar src={PHOTO} initials="DW" />)

    await waitFor(() => expect(screen.getByText("DW")).toBeInTheDocument())
    expect(photo()).not.toBeInTheDocument()
  })

  test("décoratif : le nom est écrit à côté, l'image n'a pas de texte alternatif", async () => {
    render(<PersonAvatar src={PHOTO} initials="DW" />)

    expect(avatar()).toHaveAttribute("aria-hidden", "true")
    await waitFor(() => expect(photo()).toHaveAttribute("alt", ""))
  })

  test("cadre or fin autour de l'avatar, avec ou sans photo : il ne change pas de taille quand la photo arrive", async () => {
    const { rerender } = render(<PersonAvatar src={null} initials="DW" />)
    expect(avatar()).toHaveClass("border", "border-primary/50", "size-9")

    rerender(<PersonAvatar src={PHOTO} initials="DW" />)
    await waitFor(() => expect(photo()).toBeInTheDocument())
    expect(avatar()).toHaveClass("border", "border-primary/50", "size-9")
  })

  test("la taille et la couleur des initiales se règlent par l'appelant", () => {
    render(
      <PersonAvatar
        src={null}
        initials="DW"
        className="size-10"
        fallbackClassName="bg-primary text-primary-foreground"
      />
    )

    expect(avatar()).toHaveClass("size-10")
    expect(avatar()).not.toHaveClass("size-9")
    expect(screen.getByText("DW")).toHaveClass("bg-primary", "text-primary-foreground")
  })
})
