import { zodResolver } from "@hookform/resolvers/zod"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useState } from "react"
import { useForm, useWatch, type FieldPath } from "react-hook-form"
import { describe, expect, test, vi } from "vitest"

import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import {
  createPropertySchema,
  type CreateProperty,
  type CreatePropertyDto,
} from "@/features/properties/dto/schema"

import { PropertyStepLocation } from "../components/form/steps/property-step-location"
import { EMPTY_PROPERTY } from "../hooks/use-property-form"
import { toMapPositions } from "../services/properties.utils"
import { PROPERTY_STEPS } from "../types/property-step"

// Le `ModalProvider` ferme sa fenêtre quand la route change : il lit le chemin courant.
vi.mock("next/navigation", () => ({ usePathname: () => "/properties/editor" }))

// L'adresse proposée d'après la position, sans charger les rues depuis GitHub.
vi.mock("@/components/shared/Map/gta-places", () => ({
  findGtaAddress: vi.fn(async () => "Prosperity St, Del Perro"),
}))

// La carte (Leaflet, noms de rues chargés en ligne) est remplacée par un cadre qui donne ses repères
// et la vue de départ qu'on lui a donnée (`data-viewport`). Un bouton simule un clic sur la carte
// quand elle en accepte (`onSelect`), un autre un déplacement quand elle remonte sa vue
// (`onViewChange`) ; comme la vraie carte, elle remonte sa vue au montage et quand elle suit un
// repère qui change (centrée dessus, zoom 4).
vi.mock("@/components/shared/Map/gta-map", async () => {
  const { useEffect, useRef } = await import("react")
  type Position = readonly [number, number]
  return {
    GtaMap: ({
      positions,
      label,
      onSelect,
      viewport,
      onViewChange,
    }: {
      positions: readonly Position[]
      label?: string
      onSelect?: (position: Position) => void
      viewport?: { center: Position; zoom: number }
      onViewChange?: (view: { center: Position; zoom: number }) => void
    }) => {
      const key = JSON.stringify(positions)
      const mounted = useRef(false)
      useEffect(() => {
        const first = !mounted.current
        mounted.current = true
        onViewChange?.({
          // Au montage, la vue donnée ; ensuite, centrée sur le repère.
          center: (first && viewport?.center) || positions[0] || [0, 1500],
          zoom: (first && viewport?.zoom) || 4,
        })
        // `key` résume `positions`.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [key])
      return (
        <div
          role="img"
          aria-label={label}
          data-viewport={JSON.stringify(viewport ?? null)}
        >
          {JSON.stringify(positions)}
          {onSelect ? (
            <button
              type="button"
              onClick={() => onSelect([140.8761, -301.6849])}
            >
              Cliquer sur la carte
            </button>
          ) : null}
          {onViewChange ? (
            <button
              type="button"
              onClick={() =>
                onViewChange({ center: [-500.4321, -600.9876], zoom: 3 })
              }
            >
              Déplacer la carte
            </button>
          ) : null}
        </div>
      )
    },
  }
})

// L'étape seule, dans le formulaire des quatre étapes : un bouton valide ses champs comme le fait
// « Continuer » (et affiche son verdict), un autre affiche les valeurs du formulaire.
function Harness({ values = {} }: { values?: Partial<CreatePropertyDto> }) {
  const form = useForm<CreatePropertyDto, unknown, CreateProperty>({
    resolver: zodResolver(createPropertySchema),
    mode: "onChange",
    defaultValues: { ...EMPTY_PROPERTY, ...values },
  })
  const watched = useWatch({ control: form.control })
  const [isValid, setIsValid] = useState<boolean | null>(null)
  return (
    <ModalProvider>
      <PropertyStepLocation
        control={form.control}
        typeOptions={[]}
        categoryOptions={[]}
        isOptionsPending={false}
        isOptionsError={false}
        onRetryOptions={vi.fn()}
      />
      <button
        type="button"
        onClick={async () =>
          setIsValid(
            await form.trigger([
              ...PROPERTY_STEPS[1].fields,
            ] as FieldPath<CreatePropertyDto>[])
          )
        }
      >
        Valider l&apos;étape
      </button>
      <output data-testid="valid">{String(isValid)}</output>
      <output data-testid="values">{JSON.stringify(watched)}</output>
    </ModalProvider>
  )
}

const values = () =>
  JSON.parse(screen.getByTestId("values").textContent ?? "{}") as Record<
    string,
    unknown
  >
// Le repère, le centre et le zoom de la carte, tels que le formulaire les tient (`mapView`).
type MapViewValues = {
  x?: number | null
  y?: number | null
  center?: [number, number] | null
  zoom?: number | null
} | null
const mapView = () => values().mapView as MapViewValues
const validate = () =>
  fireEvent.click(screen.getByRole("button", { name: "Valider l'étape" }))
const address = () => screen.getByRole("textbox", { name: "Adresse" })
const x = () => screen.getByRole("textbox", { name: "Coordonnée X" })
const y = () => screen.getByRole("textbox", { name: "Coordonnée Y" })
const map = () =>
  screen.getByRole("img", { name: "Emplacement du bien sur la carte" })

function type(element: HTMLElement, text: string) {
  fireEvent.change(element, { target: { value: text } })
  fireEvent.blur(element)
}

// Les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

describe("PropertyStepLocation : les champs", () => {
  test("l'adresse, obligatoire, puis les coordonnées X et Y, facultatives", () => {
    render(<Harness />)

    expect(address()).toHaveAttribute("aria-required", "true")
    expect(x()).not.toHaveAttribute("aria-required")
    expect(y()).not.toHaveAttribute("aria-required")
    // Une seule étoile : celle de l'adresse.
    expect(screen.getAllByText("*")).toHaveLength(1)
  })

  test("les coordonnées s'affichent comme le jeu les donne : point décimal, sans séparateur", () => {
    render(<Harness values={{ mapView: { x: -1265.42, y: -812.77 } }} />)

    expect(x()).toHaveValue("-1265.42")
    expect(y()).toHaveValue("-812.77")
  })

  test("les coordonnées ne sont pas arrondies : l'affichage s'arrête à trois décimales, la valeur reste entière", async () => {
    render(
      <Harness
        values={{
          mapView: { x: -1266.28861003861, y: -811.585365853658 },
        }}
      />
    )

    expect(x()).toHaveValue("-1266.289")
    // Le champ perd le focus sans qu'on y ait touché : la valeur du formulaire n'est pas ré-arrondie.
    fireEvent.focus(x())
    fireEvent.blur(x())
    fireEvent.focus(y())
    fireEvent.blur(y())

    await waitFor(() => expect(mapView()?.x).toBe(-1266.28861003861))
    expect(mapView()?.y).toBe(-811.585365853658)
  })

  test("une coordonnée tapée est gardée exactement, sans arrondi", async () => {
    render(<Harness />)

    type(x(), "-1266.28861003861")
    type(y(), "-811.585365853658")

    await waitFor(() =>
      expect(mapView()).toMatchObject({
        x: -1266.28861003861,
        y: -811.585365853658,
      })
    )
  })

  test("la saisie devient un nombre dans le formulaire", async () => {
    render(<Harness />)

    type(x(), "-75.5")
    type(y(), "-818")

    await waitFor(() => expect(mapView()).toMatchObject({ x: -75.5, y: -818 }))
  })
})

describe("PropertyStepLocation : la validation", () => {
  test("sans adresse, l'étape est refusée et l'erreur s'affiche sous le champ", async () => {
    render(<Harness />)

    validate()

    expect(
      await screen.findByText("Saisissez l'adresse du bien.")
    ).toBeInTheDocument()
    expect(screen.getByTestId("valid")).toHaveTextContent("false")
    expect(address()).toHaveAttribute("aria-invalid", "true")
  })

  test("sans coordonnées, l'étape passe : la position est facultative", async () => {
    render(<Harness values={{ address: "4 Vespucci Boulevard, Del Perro" }} />)

    validate()

    await waitFor(() =>
      expect(screen.getByTestId("valid")).toHaveTextContent("true")
    )
    for (const field of [x(), y()]) {
      expect(field).not.toHaveAttribute("aria-invalid", "true")
    }
    expect(
      screen.queryByText("Renseignez les deux coordonnées.")
    ).not.toBeInTheDocument()
  })

  test("X sans Y : l'erreur est sous Y, et vider X l'efface", async () => {
    render(
      <Harness
        values={{ address: "4 Vespucci Boulevard", mapView: { x: -1265.42 } }}
      />
    )

    validate()
    expect(
      await screen.findByText("Renseignez les deux coordonnées.")
    ).toBeInTheDocument()
    expect(y()).toHaveAttribute("aria-invalid", "true")

    type(x(), "")

    await waitFor(() =>
      expect(
        screen.queryByText("Renseignez les deux coordonnées.")
      ).not.toBeInTheDocument()
    )
  })

  test("une coordonnée hors de la carte est ramenée à la borne par le champ", async () => {
    render(<Harness />)

    type(x(), "25000")

    await waitFor(() => expect(mapView()?.x).toBe(10000))
  })
})

describe("PropertyStepLocation : l'aperçu de carte", () => {
  test("sans coordonnées, pas de repère ; il apparaît quand les deux sont saisies", async () => {
    render(<Harness />)
    expect(map()).toHaveTextContent("[]")

    type(x(), "-75")
    expect(map()).toHaveTextContent("[]")
    type(y(), "-818")

    await waitFor(() => expect(map()).toHaveTextContent("[[-75,-818]]"))
  })

  test("un clic sur l'aperçu pose le repère : X et Y, tels que la carte les donne, sans arrondi", async () => {
    render(<Harness />)

    fireEvent.click(
      within(map()).getByRole("button", { name: "Cliquer sur la carte" })
    )

    await waitFor(() =>
      expect(mapView()).toMatchObject({ x: 140.8761, y: -301.6849 })
    )
    expect(map()).toHaveTextContent("[[140.8761,-301.6849]]")
  })

  test("« Ouvrir la carte » ouvre la fenêtre « Coordonnées GPS » avec la position du bien", async () => {
    render(<Harness values={{ mapView: { x: -1265.42, y: -812.77 } }} />)

    click(screen.getByRole("button", { name: "Ouvrir la carte" }))

    const dialog = await screen.findByRole("dialog", {
      name: "Coordonnées GPS",
    })
    expect(
      within(dialog).getByRole("textbox", { name: "Coordonnée X" })
    ).toHaveValue("-1265.42")
  })

  test("la position posée dans la fenêtre remplit les deux champs, sans arrondi", async () => {
    render(<Harness />)
    click(screen.getByRole("button", { name: "Ouvrir la carte" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Coordonnées GPS",
    })

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cliquer sur la carte" })
    )
    click(within(dialog).getByRole("button", { name: "Valider la position" }))

    await waitFor(() =>
      expect(mapView()).toMatchObject({ x: 140.8761, y: -301.6849 })
    )
    expect(x()).toHaveValue("140.876")
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("« Annuler » dans la fenêtre ne touche pas au formulaire", async () => {
    render(<Harness values={{ mapView: { x: -1265.42, y: -812.77 } }} />)
    click(screen.getByRole("button", { name: "Ouvrir la carte" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Coordonnées GPS",
    })

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cliquer sur la carte" })
    )
    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(mapView()).toMatchObject({ x: -1265.42, y: -812.77 })
  })
})

describe("PropertyStepLocation : l'adresse proposée d'après la position", () => {
  test("adresse vide : les coordonnées saisies la remplissent (rue, quartier)", async () => {
    render(<Harness />)

    type(x(), "-1265.42")
    type(y(), "-812.77")

    await waitFor(() =>
      expect(address()).toHaveValue("Prosperity St, Del Perro")
    )
    expect(values().address).toBe("Prosperity St, Del Perro")
  })

  test("coordonnées tapées : une adresse déjà saisie n'est pas remplacée", async () => {
    render(<Harness values={{ address: "4 Vespucci Boulevard, Del Perro" }} />)

    type(x(), "-1265.42")
    type(y(), "-812.77")
    await waitFor(() => expect(map()).toHaveTextContent("[[-1265.42,-812.77]]"))

    expect(address()).toHaveValue("4 Vespucci Boulevard, Del Perro")
  })

  test("un clic sur l'aperçu remplace une adresse tapée à la main", async () => {
    render(<Harness values={{ address: "4 Vespucci Boulevard" }} />)

    fireEvent.click(
      within(map()).getByRole("button", { name: "Cliquer sur la carte" })
    )

    await waitFor(() =>
      expect(address()).toHaveValue("Prosperity St, Del Perro")
    )
  })

  test("« Valider la position » dans la fenêtre remplace aussi l'adresse", async () => {
    render(<Harness values={{ address: "4 Vespucci Boulevard" }} />)
    click(screen.getByRole("button", { name: "Ouvrir la carte" }))
    const dialog = await screen.findByRole("dialog", {
      name: "Coordonnées GPS",
    })

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cliquer sur la carte" })
    )
    click(within(dialog).getByRole("button", { name: "Valider la position" }))

    await waitFor(() =>
      expect(address()).toHaveValue("Prosperity St, Del Perro")
    )
  })
})

describe("PropertyStepLocation : tout dans `mapView` : repère, centre et zoom", () => {
  const WITH_MARKER = { mapView: { x: -1265.42, y: -812.77 } }

  test("avec un repère, le centrage de départ est enregistré sans toucher la carte", async () => {
    render(<Harness values={WITH_MARKER} />)

    await waitFor(() =>
      expect(mapView()).toEqual({
        x: -1265.42,
        y: -812.77,
        center: [-1265.42, -812.77],
        zoom: 4,
      })
    )
  })

  test("sans coordonnées, aucune vue n'est enregistrée", async () => {
    render(<Harness />)

    await waitFor(() => expect(map()).toBeInTheDocument())
    expect(mapView()).toBeNull()
  })

  test("un déplacement ou un zoom enregistre le centre et le zoom, tels que la carte les renvoie", async () => {
    render(<Harness values={WITH_MARKER} />)

    fireEvent.click(
      within(map()).getByRole("button", { name: "Déplacer la carte" })
    )

    await waitFor(() =>
      expect(mapView()).toEqual({
        x: -1265.42,
        y: -812.77,
        center: [-500.4321, -600.9876],
        zoom: 3,
      })
    )
  })

  test("la vue enregistrée se réaffiche telle quelle : elle est donnée à la carte", () => {
    render(
      <Harness
        values={{
          mapView: {
            x: -1265.42,
            y: -812.77,
            center: [-900.5, -700.25],
            zoom: 3,
          },
        }}
      />
    )

    expect(JSON.parse(map().dataset.viewport!)).toEqual({
      center: [-900.5, -700.25],
      zoom: 3,
    })
  })

  test("sans repère, aucune vue n'est donnée à la carte, même si le formulaire en garde une", () => {
    render(
      <Harness values={{ mapView: { center: [-900.5, -700.25], zoom: 3 } }} />
    )

    expect(JSON.parse(map().dataset.viewport!)).toBeNull()
  })

  test("coordonnées retirées : la carte n'est plus recadrée sur l'ancienne vue", async () => {
    render(<Harness values={WITH_MARKER} />)
    await waitFor(() => expect(mapView()?.zoom).toBe(4))

    type(x(), "")

    await waitFor(() => expect(map()).toHaveTextContent("[]"))
    expect(JSON.parse(map().dataset.viewport!)).toBeNull()
  })

  test("coordonnées tapées sur un bien neuf : la vue apparaît, centrée sur le repère", async () => {
    render(<Harness />)

    type(x(), "-75")
    type(y(), "-818")

    await waitFor(() =>
      expect(mapView()).toEqual({
        x: -75,
        y: -818,
        center: [-75, -818],
        zoom: 4,
      })
    )
  })

  test("le repère se déplace sans écraser la vue, et la vue sans écraser le repère", async () => {
    render(<Harness values={WITH_MARKER} />)
    await waitFor(() => expect(mapView()?.center).toEqual([-1265.42, -812.77]))

    fireEvent.click(
      within(map()).getByRole("button", { name: "Déplacer la carte" })
    )
    await waitFor(() => expect(mapView()?.zoom).toBe(3))
    fireEvent.click(
      within(map()).getByRole("button", { name: "Cliquer sur la carte" })
    )

    await waitFor(() =>
      expect(mapView()).toMatchObject({ x: 140.8761, y: -301.6849 })
    )
    expect(mapView()?.zoom).toBeDefined()
  })
})

describe("toMapPositions", () => {
  test("un repère seulement si les deux coordonnées sont sur la carte", () => {
    expect(toMapPositions(-1265.42, -812.77)).toEqual([[-1265.42, -812.77]])
    expect(toMapPositions(0, 0)).toEqual([[0, 0]])
    expect(toMapPositions(null, -812.77)).toEqual([])
    expect(toMapPositions(-1265.42, undefined)).toEqual([])
    expect(toMapPositions(20000, 0)).toEqual([])
    expect(toMapPositions(Number.NaN, 0)).toEqual([])
  })
})
