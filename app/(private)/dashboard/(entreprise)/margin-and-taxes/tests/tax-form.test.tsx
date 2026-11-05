import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { TAX } from "@/constants/tax"
import { Conflict } from "@/core/http/http-errors"
import type { Tax } from "@/features/taxes/dto/schema"
import { toast } from "@/lib/toaster"

import { TaxForm } from "../components/form/tax-form"
import { createTaxApi, updateTaxApi } from "../services/taxes.api"
import { TAXES } from "../services/taxes.queries"

vi.mock("../services/taxes.api", () => ({
  fetchTaxCollectionApi: vi.fn(),
  createTaxApi: vi.fn(),
  updateTaxApi: vi.fn(),
  removeTaxApi: vi.fn(),
  removeTaxesApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

const createApi = vi.mocked(createTaxApi)
const updateApi = vi.mocked(updateTaxApi)

const TAX_ROW: Tax = {
  id: "t1",
  name: "Taxe de vente",
  type: "percent",
  value: 7,
  description: "Sur chaque vente",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}

function renderForm(tax?: Tax) {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const invalidate = vi.spyOn(queryClient, "invalidateQueries")
  render(
    <QueryClientProvider client={queryClient}>
      <TaxForm tax={tax} onSuccess={onSuccess} />
    </QueryClientProvider>
  )
  return { onSuccess, invalidate }
}

const nameField = () =>
  screen.getByRole("textbox", { name: new RegExp(`^${TAX.form.name}`) })
const rateField = () =>
  screen.getByRole("textbox", { name: new RegExp(`^${TAX.form.value}`) })
const amountField = () =>
  screen.getByRole("textbox", { name: new RegExp(`^${TAX.form.amount}`) })
const findRateField = () =>
  screen.findByRole("textbox", { name: new RegExp(`^${TAX.form.value}`) })
const slider = () => document.querySelector('[data-slot="slider"]')
const typeField = () =>
  screen.getByRole("combobox", { name: new RegExp(`^${TAX.form.type}`) })
const descriptionField = () =>
  screen.getByRole("textbox", { name: TAX.form.description })
const submit = (name: string) =>
  screen.getByRole("button", { name: new RegExp(name) })

// Le Select de Base UI réagit au pointeur, pas au seul `click`.
function press(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function chooseType(label: string) {
  press(typeField())
  press(screen.getByRole("option", { name: label }))
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("TaxForm — ajout", () => {
  test("l'aperçu d'un pourcentage s'ajoute au prix", async () => {
    renderForm()
    chooseType(TAX.type.percent)
    fireEvent.change(await findRateField(), { target: { value: "7" } })
    expect(await screen.findByText("428 $")).toBeInTheDocument()
    expect(screen.getByText("+ 28 $")).toBeInTheDocument()
    expect(screen.getByText("400 + (400 × 7) ÷ 100 = 428")).toBeInTheDocument()
  })

  test("un formulaire vide affiche les messages de la feature : nom et taux obligatoires, description non", async () => {
    renderForm()
    fireEvent.click(submit(TAX.button.submitCreate))
    expect(
      await screen.findByText("Saisissez le nom de la taxe.")
    ).toBeInTheDocument()
    expect(screen.getByText("Saisissez une valeur.")).toBeInTheDocument()
    expect(createApi).not.toHaveBeenCalled()
  })

  test("envoie le nom, le type, la valeur entière et la description, invalide la liste et se ferme", async () => {
    createApi.mockResolvedValue(TAX_ROW)
    const { onSuccess, invalidate } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Taxe de vente" } })
    chooseType(TAX.type.percent)
    fireEvent.change(await findRateField(), { target: { value: "7" } })
    fireEvent.change(descriptionField(), {
      target: { value: "Sur chaque vente" },
    })
    fireEvent.click(submit(TAX.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi).toHaveBeenCalledWith({
      name: "Taxe de vente",
      type: "percent",
      value: 7,
      description: "Sur chaque vente",
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: TAXES.collection })
    expect(toast.success).toHaveBeenCalledWith({ title: TAX.success.create })
  })

  test("la description est facultative : un texte vide part tel quel, le service le range en null", async () => {
    createApi.mockResolvedValue({ ...TAX_ROW, description: null })
    const { onSuccess } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Taxe de luxe" } })
    chooseType(TAX.type.percent)
    fireEvent.change(await findRateField(), { target: { value: "10" } })
    fireEvent.click(submit(TAX.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi).toHaveBeenCalledWith({
      name: "Taxe de luxe",
      type: "percent",
      value: 10,
      description: "",
    })
  })

  test("un nom déjà pris : toast d'erreur avec le message de l'API, la saisie reste", async () => {
    createApi.mockRejectedValue(new Conflict("Une taxe porte déjà ce nom."))
    const { onSuccess } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Taxe de vente" } })
    fireEvent.change(amountField(), { target: { value: "7" } })
    fireEvent.click(submit(TAX.button.submitCreate))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith({
        title: TAX.error.create,
        description: "Une taxe porte déjà ce nom.",
      })
    )
    expect(onSuccess).not.toHaveBeenCalled()
    expect(nameField()).toHaveValue("Taxe de vente")
  })
})

describe("TaxForm — type", () => {
  test("la liste « Type » propose Fixe puis Pourcentage, et un ajout démarre sur Fixe", () => {
    renderForm()
    expect(typeField()).toHaveTextContent(TAX.type.fixed)
    press(typeField())
    expect(
      within(screen.getByRole("listbox"))
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual([TAX.type.fixed, TAX.type.percent])
  })

  test("Fixe (par défaut) : un champ « Montant » en dollars, ni taux ni curseur", () => {
    renderForm()
    expect(amountField()).toBeInTheDocument()
    expect(
      screen.queryByRole("textbox", { name: new RegExp(`^${TAX.form.value}`) })
    ).not.toBeInTheDocument()
    expect(slider()).not.toBeInTheDocument()
  })

  test("Pourcentage : le taux et son curseur remplacent le champ « Montant »", async () => {
    renderForm()
    chooseType(TAX.type.percent)

    expect(await findRateField()).toBe(rateField())
    expect(slider()).toBeInTheDocument()
    expect(
      screen.queryByRole("textbox", { name: new RegExp(`^${TAX.form.amount}`) })
    ).not.toBeInTheDocument()
  })

  test("Fixe : l'aperçu ajoute le montant tel quel au prix", async () => {
    renderForm()
    fireEvent.change(amountField(), { target: { value: "500" } })

    expect(await screen.findByText("900 $")).toBeInTheDocument()
    expect(screen.getByText("+ 500 $")).toBeInTheDocument()
    expect(screen.getByText("400 + 500 = 900")).toBeInTheDocument()
  })

  test("Fixe : envoie le type et le montant en dollars", async () => {
    createApi.mockResolvedValue({ ...TAX_ROW, type: "fixed", value: 500 })
    const { onSuccess } = renderForm()

    fireEvent.change(nameField(), { target: { value: "Frais de dossier" } })
    fireEvent.change(amountField(), { target: { value: "500" } })
    fireEvent.click(submit(TAX.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(createApi).toHaveBeenCalledWith({
      name: "Frais de dossier",
      type: "fixed",
      value: 500,
      description: "",
    })
  })

  test("un montant fixe peut dépasser 100", async () => {
    renderForm()
    fireEvent.change(nameField(), { target: { value: "Frais" } })
    fireEvent.change(amountField(), { target: { value: "2500" } })
    fireEvent.click(submit(TAX.button.submitCreate))

    await waitFor(() => expect(createApi).toHaveBeenCalled())
    expect(createApi).toHaveBeenCalledWith(
      expect.objectContaining({ type: "fixed", value: 2500 })
    )
  })

  test("Fixe → Pourcentage : un montant trop haut pour un taux est vidé, pas envoyé", async () => {
    renderForm({ ...TAX_ROW, type: "fixed", value: 500 })
    expect(amountField()).toHaveValue("500")

    chooseType(TAX.type.percent)
    expect(await findRateField()).toHaveValue("")
  })

  test("Fixe → Pourcentage : un montant qui tient dans un taux (7) est gardé", async () => {
    renderForm({ ...TAX_ROW, type: "fixed", value: 7 })
    chooseType(TAX.type.percent)
    expect(await findRateField()).toHaveValue("7")
  })
})

describe("TaxForm — modification", () => {
  test("repart de la taxe : nom, type, taux et description", () => {
    renderForm(TAX_ROW)
    expect(nameField()).toHaveValue("Taxe de vente")
    expect(typeField()).toHaveTextContent(TAX.type.percent)
    expect(rateField()).toHaveValue("7")
    expect(descriptionField()).toHaveValue("Sur chaque vente")
  })

  test("sans changement, « Enregistrer » est désactivé", () => {
    renderForm(TAX_ROW)
    expect(submit(TAX.button.submitUpdate)).toBeDisabled()
  })

  test("vider la description l'envoie vide : c'est l'effacement", async () => {
    updateApi.mockResolvedValue({ ...TAX_ROW, description: null })
    const { onSuccess } = renderForm(TAX_ROW)

    fireEvent.change(descriptionField(), { target: { value: "" } })
    const button = submit(TAX.button.submitUpdate)
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updateApi).toHaveBeenCalledWith(
      "t1",
      expect.objectContaining({ description: "" })
    )
    expect(toast.success).toHaveBeenCalledWith({ title: TAX.success.update })
  })
})
