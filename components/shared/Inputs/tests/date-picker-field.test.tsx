import { zodResolver } from "@hookform/resolvers/zod"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useForm, type Resolver } from "react-hook-form"
import { expect, test, vi } from "vitest"
import { z } from "zod"

import { DatePickerField } from "../date-picker-field"

const schema = z.object({
  date: z.string().refine((value) => value !== "", "Choisissez une date."),
})
type Values = z.infer<typeof schema>

const MIN = new Date(1990, 0, 1)
const MAX = new Date(1999, 11, 31)

function Harness({
  defaultValue = "",
  clearable = false,
  disabled = false,
  minDate = MIN,
  maxDate = MAX,
  onValid = vi.fn(),
}: {
  defaultValue?: string
  clearable?: boolean
  disabled?: boolean
  minDate?: Date
  maxDate?: Date
  onValid?: (values: Values) => void
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema) as unknown as Resolver<Values>,
    defaultValues: { date: defaultValue },
  })
  return (
    <form onSubmit={form.handleSubmit(onValid)} noValidate>
      <DatePickerField
        control={form.control}
        name="date"
        label="Date de naissance"
        minDate={minDate}
        maxDate={maxDate}
        defaultMonth={new Date(1994, 3, 1)}
        clearable={clearable}
        disabled={disabled}
        labelClassName="classe-label"
        triggerClassName="classe-bouton"
      />
      <button type="submit">Envoyer</button>
    </form>
  )
}

const trigger = () => screen.getByRole("button", { name: /Date de naissance/ })

test("sans valeur : le texte d'invite, le libellé lié au bouton", () => {
  render(<Harness />)
  expect(trigger()).toHaveTextContent("Choisir une date")
  expect(trigger()).toHaveClass("classe-bouton")
  expect(screen.getByLabelText("Date de naissance")).toBe(trigger())
  expect(screen.getByText("Date de naissance")).toHaveClass("classe-label")
})

test("avec une valeur : la date en toutes lettres, en français", () => {
  render(<Harness defaultValue="1994-04-12" />)
  expect(trigger()).toHaveTextContent("12 avril 1994")
})

const calendar = () => screen.findByRole("grid")
const day = (name: string) => screen.getByRole("button", { name })
const closed = () =>
  waitFor(() => expect(screen.queryByRole("grid")).not.toBeInTheDocument())

test("cliquer sur le libellé ouvre le sélecteur", async () => {
  render(<Harness />)
  fireEvent.click(screen.getByText("Date de naissance"))
  expect(await calendar()).toBeInTheDocument()
})

test("le sélecteur est en français, ouvert sur le mois de la date choisie", async () => {
  render(<Harness defaultValue="1994-04-12" />)
  fireEvent.click(trigger())
  await calendar()

  expect(day("mardi 12 avril 1994, sélectionné")).toBeInTheDocument()
  expect(day("vendredi 15 avril 1994")).toBeInTheDocument()
  expect(screen.getByLabelText("Choisir le mois")).toHaveValue("3")
  expect(screen.getByLabelText("Choisir l'année")).toHaveValue("1994")
})

test("sans date, il s'ouvre sur le mois par défaut demandé", async () => {
  render(<Harness />)
  fireEvent.click(trigger())
  await calendar()
  expect(day("vendredi 15 avril 1994")).toBeInTheDocument()
})

test("choisir un jour renseigne le champ en AAAA-MM-JJ, ferme le sélecteur et l'affiche", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  fireEvent.click(trigger())
  await calendar()

  fireEvent.click(day("vendredi 15 avril 1994"))
  await closed()
  expect(trigger()).toHaveTextContent("15 avril 1994")

  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
  expect(onValid.mock.calls[0][0]).toEqual({ date: "1994-04-15" })
})

test("les menus du mois et de l'année couvrent exactement les bornes", async () => {
  render(<Harness defaultValue="1994-04-12" />)
  fireEvent.click(trigger())
  await calendar()

  const years = within(screen.getByLabelText("Choisir l'année"))
    .getAllByRole("option")
    .map((option) => option.getAttribute("value"))
  expect(years).toEqual([
    "1990",
    "1991",
    "1992",
    "1993",
    "1994",
    "1995",
    "1996",
    "1997",
    "1998",
    "1999",
  ])
})

test("les jours hors des bornes sont désactivés, ceux des bornes restent choisissables", async () => {
  render(
    <Harness
      defaultValue="1994-04-12"
      minDate={new Date(1994, 3, 5)}
      maxDate={new Date(1994, 3, 20)}
    />
  )
  fireEvent.click(trigger())
  await calendar()

  expect(day("dimanche 3 avril 1994")).toBeDisabled()
  expect(day("mardi 5 avril 1994")).toBeEnabled()
  expect(day("mercredi 20 avril 1994")).toBeEnabled()
  expect(day("mardi 26 avril 1994")).toBeDisabled()
})

test("aux bornes de mois, la navigation s'arrête : ni après la date maximale ni avant la minimale", async () => {
  const { unmount } = render(<Harness defaultValue="1999-12-31" />)
  fireEvent.click(trigger())
  await calendar()
  expect(screen.getByRole("button", { name: /mois suivant/i })).toHaveAttribute(
    "aria-disabled",
    "true"
  )
  expect(day("vendredi 31 décembre 1999, sélectionné")).toBeEnabled()
  unmount()

  render(<Harness defaultValue="1990-01-15" />)
  fireEvent.click(trigger())
  await calendar()
  expect(
    screen.getByRole("button", { name: /mois précédent/i })
  ).toHaveAttribute("aria-disabled", "true")
  expect(day("lundi 1 janvier 1990")).toBeEnabled()
})

test("champ facultatif : « Effacer la date » vide le champ, seulement s'il y a une date", async () => {
  const { unmount } = render(<Harness clearable />)
  fireEvent.click(trigger())
  await calendar()
  expect(
    screen.queryByRole("button", { name: "Effacer la date" })
  ).not.toBeInTheDocument()
  unmount()

  const onValid = vi.fn()
  const { unmount: unmountFilled } = render(
    <Harness clearable defaultValue="1994-04-12" onValid={onValid} />
  )
  fireEvent.click(trigger())
  await calendar()
  fireEvent.click(screen.getByRole("button", { name: "Effacer la date" }))
  await closed()
  expect(trigger()).toHaveTextContent("Choisir une date")
  unmountFilled()
})

test("sans `clearable`, pas de bouton pour effacer", async () => {
  render(<Harness defaultValue="1994-04-12" />)
  fireEvent.click(trigger())
  await calendar()
  expect(
    screen.queryByRole("button", { name: "Effacer la date" })
  ).not.toBeInTheDocument()
})

test("une date obligatoire manquante : l'erreur est liée au bouton, puis disparaît", async () => {
  const onValid = vi.fn()
  render(<Harness onValid={onValid} />)
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))

  const error = await screen.findByText("Choisissez une date.")
  expect(trigger()).toHaveAttribute("aria-invalid", "true")
  expect(trigger().getAttribute("aria-describedby")).toBe(error.id)
  expect(onValid).not.toHaveBeenCalled()

  fireEvent.click(trigger())
  await calendar()
  fireEvent.click(day("vendredi 15 avril 1994"))
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }))
  await waitFor(() => expect(onValid).toHaveBeenCalledTimes(1))
})

test("désactivé : le bouton ne s'ouvre pas et garde sa valeur affichée", () => {
  render(<Harness defaultValue="1994-04-12" disabled />)
  expect(trigger()).toBeDisabled()
  expect(trigger()).toHaveTextContent("12 avril 1994")
  fireEvent.click(screen.getByText("Date de naissance"))
  expect(screen.queryByRole("grid")).not.toBeInTheDocument()
})
