import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { stubImageLoading } from "@/components/shared/Avatars/tests/fake-image"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { EditEmployeeModal } from "../components/modal/edit-employee-modal"

vi.mock("../services/employees.api", () => ({
  createEmployeeApi: vi.fn(),
  updateEmployeeApi: vi.fn(),
  changeEmployeeRoleApi: vi.fn(),
  fetchEmployeeGradesApi: vi.fn().mockResolvedValue([]),
  removeEmployeeApi: vi.fn(),
  removeEmployeesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const PHOTO = "https://stockage.test/photos/employees/1.jpg?signature=abc"

const WESTON: Employee = {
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
  account: null,
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

function Opener({ employee }: { employee: Employee }) {
  const { open } = useModalController()
  return (
    <button
      onClick={() =>
        open({
          components: (
            <EditEmployeeModal employee={employee} canChangeRole={false} />
          ),
        })
      }
    >
      open
    </button>
  )
}

async function openWith(employee: Employee) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ModalProvider>
        <Opener employee={employee} />
      </ModalProvider>
    </QueryClientProvider>
  )
  fireEvent.click(screen.getByText("open"))
  const dialog = await screen.findByRole("dialog", {
    name: EMPLOYEE.form.editTitle,
  })
  return within(dialog).getByRole("img", { name: "Dominic Weston" })
}

afterEach(() => vi.unstubAllGlobals())
beforeEach(() => stubImageLoading("load"))

describe("Modifier la fiche : l'avatar de l'en-tête", () => {
  test("la photo de l'employé, quand il en a une", async () => {
    const avatar = await openWith({ ...WESTON, photoUrl: PHOTO })

    await waitFor(() =>
      expect(avatar.querySelector("img")).toHaveAttribute("src", PHOTO)
    )
    expect(within(avatar).queryByText("DW")).not.toBeInTheDocument()
  })

  test("ses initiales sans photo", async () => {
    const avatar = await openWith(WESTON)

    expect(within(avatar).getByText("DW")).toBeInTheDocument()
    expect(avatar.querySelector("img")).not.toBeInTheDocument()
  })
})
