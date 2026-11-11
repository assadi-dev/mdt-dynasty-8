import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { ZONE } from "@/constants/zone"
import { Conflict } from "@/core/http/http-errors"
import type { Zone } from "@/features/zones/dto/schema"
import { toast } from "@/lib/toaster"

import { ZoneForm } from "../components/form/zone-form"
import { createZoneApi, updateZoneApi } from "../services/zones.api"
import { ZONES } from "../services/zones.queries"

vi.mock("../services/zones.api", () => ({
  fetchZoneCollectionApi: vi.fn(),
  createZoneApi: vi.fn(),
  updateZoneApi: vi.fn(),
  removeZoneApi: vi.fn(),
  removeZonesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const createApi = vi.mocked(createZoneApi)
const updateApi = vi.mocked(updateZoneApi)

const ZONE_ROW: Zone = {
  id: "z1",
  name: "Nord",
  description: "Blaine County",
  createdAt: new Date("2026-11-01T10:00:00Z"),
  updatedAt: new Date("2026-11-02T10:00:00Z"),
}

function renderForm(zone?: Zone) {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <ZoneForm zone={zone} onSuccess={onSuccess} />
    </QueryClientProvider>
  )
  return { onSuccess, invalidate }
}

const nameField = () =>
  screen.getByRole("textbox", { name: new RegExp(`^${ZONE.form.name}`) })
const descriptionField = () =>
  screen.getByRole("textbox", { name: ZONE.form.description })
const submit = (name: string) =>
  screen.getByRole("button", { name: new RegExp(name) })

beforeEach(() => {
  vi.resetAllMocks()
})

describe("ZoneForm — ajout", () => {
  test("un formulaire vide affiche le message de la feature : seul le nom est obligatoire", async () => {
    renderForm()
    fireEvent.click(submit(ZONE.button.submitCreate))
    expect(
      await screen.findByText("Saisissez le nom de la zone.")
    ).toBeInTheDocument()
    expect(createApi).not.toHaveBeenCalled()
  })

  test("envoie le nom et la description, invalide la liste (celle des employés aussi) et se ferme", async () => {
    createApi.mockResolvedValue(ZONE_ROW)
    const { onSuccess, invalidate } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Nord" } })
    fireEvent.change(descriptionField(), {
      target: { value: "Blaine County" },
    })
    fireEvent.click(submit(ZONE.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi).toHaveBeenCalledWith({
      name: "Nord",
      description: "Blaine County",
    })
    // Le préfixe est celui de la liste de choix de l'affectation d'un employé.
    expect(ZONES.collection).toEqual(["zones", "collection"])
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ZONES.collection })
    expect(toast.success).toHaveBeenCalledWith({ title: ZONE.success.create })
  })

  test("la description est facultative : un texte vide part tel quel, le service le range en null", async () => {
    createApi.mockResolvedValue({ ...ZONE_ROW, description: null })
    const { onSuccess } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Sud" } })
    fireEvent.click(submit(ZONE.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi).toHaveBeenCalledWith({ name: "Sud", description: "" })
  })

  test("un nom déjà pris : toast d'erreur avec le message de l'API, la saisie reste, rien ne se ferme", async () => {
    createApi.mockRejectedValue(new Conflict("Une zone porte déjà ce nom."))
    const { onSuccess } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Nord" } })
    fireEvent.click(submit(ZONE.button.submitCreate))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: ZONE.error.create,
        description: "Une zone porte déjà ce nom.",
      })
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(nameField()).toHaveValue("Nord")
  })
})

describe("ZoneForm — modification", () => {
  test("repart du secteur ; « Enregistrer » reste éteint tant que rien ne change", () => {
    renderForm(ZONE_ROW)
    expect(nameField()).toHaveValue("Nord")
    expect(descriptionField()).toHaveValue("Blaine County")
    expect(submit(ZONE.button.submitUpdate)).toBeDisabled()
  })

  test("envoie le secteur modifié par la route de l'élément et se ferme", async () => {
    updateApi.mockResolvedValue({ ...ZONE_ROW, name: "Nord-Est" })
    const { onSuccess, invalidate } = renderForm(ZONE_ROW)

    fireEvent.change(nameField(), { target: { value: "Nord-Est" } })
    fireEvent.click(submit(ZONE.button.submitUpdate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith("z1", {
      name: "Nord-Est",
      description: "Blaine County",
    })
    expect(createApi).not.toHaveBeenCalled()
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ZONES.collection })
    expect(toast.success).toHaveBeenCalledWith({ title: ZONE.success.update })
  })

  test("vider la description l'envoie vide : le service l'efface", async () => {
    updateApi.mockResolvedValue({ ...ZONE_ROW, description: null })
    const { onSuccess } = renderForm(ZONE_ROW)

    fireEvent.change(descriptionField(), { target: { value: "" } })
    fireEvent.click(submit(ZONE.button.submitUpdate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith("z1", {
      name: "Nord",
      description: "",
    })
  })
})
