import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { PROPERTY } from "@/constants/property"
import type { Property } from "@/features/properties/dto/schema"

import { PropertyCard, toPropertyMeta } from "../property-card"

const property = {
  id: "p1",
  name: "Villa Vespucci Beach",
  address: "4 Vespucci Boulevard, Del Perro",
  categoryId: "c1",
  rentalPrice: 0,
  salePrice: 125000,
  isOnline: false,
  isAvailable: true,
  photos: [],
} as unknown as Property

function renderCard(props: Partial<Parameters<typeof PropertyCard>[0]> = {}) {
  return render(
    <ul>
      <PropertyCard
        property={property}
        typeName="Villa"
        categoryName="Luxe"
        {...props}
      />
    </ul>
  )
}

describe("PropertyCard (carte partagée)", () => {
  test("le nom, « Type · Catégorie · Quartier » et les deux prix, sans rien d'autre", () => {
    const { container } = renderCard()
    expect(screen.getByText("Villa Vespucci Beach")).toBeInTheDocument()
    expect(screen.getByText("Villa · Luxe · Del Perro")).toBeInTheDocument()
    // Un prix à 0 n'est pas concerné : « — », jamais « $0 ».
    expect(screen.getByText(PROPERTY.noValue)).toBeInTheDocument()
    expect(screen.getByText("$125 000")).toBeInTheDocument()
    // Sans emplacement rempli : ni pastille, ni menu, ni pied, ni voile.
    expect(container.querySelector("button")).toBeNull()
    expect(
      container.querySelector("[aria-hidden='true'].bg-background\\/65")
    ).toBeNull()
  })

  test("les emplacements : pastille, menu et pied", () => {
    renderCard({
      badge: <span>Pastille</span>,
      menu: <button type="button">Menu</button>,
      footer: <span>Pied</span>,
    })
    expect(screen.getByText("Pastille")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument()
    expect(screen.getByText("Pied")).toBeInTheDocument()
  })

  test("un bien hors ligne est assombri seulement si la page montre l'état", () => {
    const { container, rerender } = renderCard({ dimOffline: true })
    expect(container.querySelector(".bg-background\\/65")).not.toBeNull()
    rerender(
      <ul>
        <PropertyCard
          property={property}
          typeName="Villa"
          categoryName="Luxe"
        />
      </ul>
    )
    expect(container.querySelector(".bg-background\\/65")).toBeNull()
  })

  test("« Type · Catégorie · Quartier » : le type et l'adresse sont facultatifs, leur part manque alors", () => {
    expect(
      toPropertyMeta({
        property,
        typeName: "Villa",
        categoryName: "Luxe",
      })
    ).toBe("Villa · Luxe · Del Perro")
    expect(
      toPropertyMeta({
        property: { ...property, address: null },
        typeName: undefined,
        categoryName: "Luxe",
      })
    ).toBe("Luxe")
  })
})
