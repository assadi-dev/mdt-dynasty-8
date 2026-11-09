import { render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { stubImageLoading } from "@/components/shared/Avatars/tests/fake-image"
import type { Employee } from "@/features/employees/dto/schema"

import { EmployeeIdentityCell } from "../components/table/employee-cells"

const PHOTO = "https://stockage.test/photos/employees/1.jpg?signature=abc"

const employee = (overrides: Partial<Employee> = {}): Employee => ({
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "",
  sectors: [],
  zoneIds: [],
  photoId: null,
  photoUrl: null,
  account: {
    id: "u1",
    email: "dominic.weston@dynasty8.us",
    suspended: false,
    role: { id: "r1", name: "Agent", level: 4, kind: "custom" },
  },
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
  ...overrides,
})

const photo = () => document.querySelector("img")

beforeEach(() => stubImageLoading("load"))
afterEach(() => vi.unstubAllGlobals())

describe("EmployeeIdentityCell — avatar", () => {
  test("sans photo : les initiales de la fiche", () => {
    render(<EmployeeIdentityCell employee={employee()} />)

    expect(screen.getByText("DW")).toBeInTheDocument()
    expect(photo()).not.toBeInTheDocument()
    expect(screen.getByText("Dominic Weston")).toBeInTheDocument()
  })

  test("avec une photo (`photoUrl`) : la photo dans son cadre or, à la place des initiales", async () => {
    render(<EmployeeIdentityCell employee={employee({ photoUrl: PHOTO })} />)

    await waitFor(() => expect(photo()).toHaveAttribute("src", PHOTO))
    expect(screen.queryByText("DW")).not.toBeInTheDocument()
    expect(document.querySelector('[data-slot="avatar"]')).toHaveClass(
      "border",
      "border-lux-gold/50"
    )
  })

  test("une photo qui ne charge pas (adresse signée périmée) : les initiales reviennent", async () => {
    stubImageLoading("error")
    render(<EmployeeIdentityCell employee={employee({ photoUrl: PHOTO })} />)

    await waitFor(() => expect(screen.getByText("DW")).toBeInTheDocument())
    expect(photo()).not.toBeInTheDocument()
  })

  test("cliquable (panneau de détail) : la photo reste dans le bouton, nommé par l'employé", async () => {
    const onOpen = vi.fn()
    render(
      <EmployeeIdentityCell
        employee={employee({ photoUrl: PHOTO })}
        onOpen={onOpen}
      />
    )

    await waitFor(() => expect(photo()).toBeInTheDocument())
    const button = screen.getByRole("button", { name: /Dominic Weston/ })
    expect(button).toContainElement(photo())
  })

  test("l'état du compte reste affiché à côté de la photo", async () => {
    render(
      <EmployeeIdentityCell
        employee={employee({
          photoUrl: PHOTO,
          account: {
            id: "u1",
            email: "dominic.weston@dynasty8.us",
            suspended: true,
            role: null,
          },
        })}
      />
    )

    await waitFor(() => expect(photo()).toBeInTheDocument())
    expect(screen.getByText("Compte suspendu")).toBeInTheDocument()
  })
})
