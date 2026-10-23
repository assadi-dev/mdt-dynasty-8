import { fireEvent, render } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { PROPERTY_FALLBACK_IMAGE } from "@/constants/property"

import { PropertyCover } from "../components/property-cover"

const image = (container: HTMLElement) =>
  container.querySelector("img") as HTMLImageElement

describe("PropertyCover", () => {
  test("montre la photo du bien", () => {
    const { container } = render(<PropertyCover url="https://s3/photo-1.jpg" />)

    expect(image(container)).toHaveAttribute("src", "https://s3/photo-1.jpg")
    // Décorative : le nom du bien est à côté.
    expect(image(container)).toHaveAttribute("alt", "")
  })

  test.each([null, undefined, ""])(
    "sans photo (%j), l'image de secours prend sa place",
    (url) => {
      const { container } = render(<PropertyCover url={url} />)

      expect(image(container)).toHaveAttribute("src", PROPERTY_FALLBACK_IMAGE)
    }
  )

  test("une photo qui ne se charge pas (adresse expirée) est remplacée par l'image de secours", () => {
    const { container } = render(<PropertyCover url="https://s3/expiree.jpg" />)

    fireEvent.error(image(container))

    expect(image(container)).toHaveAttribute("src", PROPERTY_FALLBACK_IMAGE)
  })

  test("une nouvelle adresse (la liste s'est rechargée) est de nouveau essayée", () => {
    const { container, rerender } = render(
      <PropertyCover url="https://s3/expiree.jpg" />
    )
    fireEvent.error(image(container))
    expect(image(container)).toHaveAttribute("src", PROPERTY_FALLBACK_IMAGE)

    rerender(<PropertyCover url="https://s3/renouvelee.jpg" />)

    expect(image(container)).toHaveAttribute("src", "https://s3/renouvelee.jpg")
  })

  test("si l'image de secours manque aussi, rien ne boucle", () => {
    const { container } = render(<PropertyCover url={null} />)

    fireEvent.error(image(container))
    fireEvent.error(image(container))

    expect(image(container)).toHaveAttribute("src", PROPERTY_FALLBACK_IMAGE)
  })

  test("hors ligne, la vignette est atténuée, secours compris", () => {
    const { container } = render(<PropertyCover url={null} offline />)

    expect(image(container).parentElement).toHaveClass("opacity-45")
  })
})
