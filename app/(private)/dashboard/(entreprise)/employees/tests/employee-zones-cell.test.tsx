import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"

import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"

import { EmployeeZonesCell } from "../components/table/employee-cells"

const employee = (zones: Employee["zones"]): Employee => ({
  id: "e1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "555-0101",
  iban: "",
  sectors: [],
  zones,
  photoId: null,
  photoUrl: null,
  account: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
})

describe("EmployeeZonesCell", () => {
  test("une zone : son nom", () => {
    render(
      <EmployeeZonesCell employee={employee([{ id: "n", name: "Nord" }])} />
    )
    expect(screen.getByText("Nord")).toBeInTheDocument()
    expect(screen.queryByText(EMPLOYEE.noZone)).not.toBeInTheDocument()
  })

  test("plusieurs zones : leurs noms à la suite, le texte entier en info-bulle (la cellule le tronque)", () => {
    render(
      <EmployeeZonesCell
        employee={employee([
          { id: "n", name: "Nord" },
          { id: "s", name: "Sud" },
        ])}
      />
    )
    const cell = screen.getByText("Nord, Sud")
    expect(cell).toHaveAttribute("title", "Nord, Sud")
    expect(cell).toHaveClass("truncate")
  })

  test("aucune zone : « Non affecté », atténué et en italique", () => {
    render(<EmployeeZonesCell employee={employee([])} />)
    const cell = screen.getByText(EMPLOYEE.noZone)
    expect(cell).toHaveClass("italic")
    expect(cell).not.toHaveAttribute("title")
  })
})
