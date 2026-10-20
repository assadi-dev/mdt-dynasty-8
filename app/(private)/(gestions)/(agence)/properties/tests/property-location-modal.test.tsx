import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { describe, expect, test, vi } from "vitest"

import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { ModalProvider } from "@/components/shared/Modals/modal-provider"
import { useModalController } from "@/hooks/use-modal-controller"

import { PropertyLocationModal } from "../components/modal/property-location-modal"

// Le `ModalProvider` ferme sa fenêtre quand la route change : il lit le chemin courant.
vi.mock("next/navigation", () => ({ usePathname: () => "/properties/editor" }))

// La carte est remplacée par un cadre qui donne ses repères et dont un bouton simule un clic.
vi.mock("@/components/shared/Map/gta-map", () => ({
  GtaMap: ({
    positions,
    label,
    onSelect,
    controls,
  }: {
    positions: readonly GtaPosition[]
    label?: string
    onSelect?: (position: GtaPosition) => void
    controls?: boolean
  }) => (
    <div role="region" aria-label={label} data-controls={String(controls)}>
      {JSON.stringify(positions)}
      <button type="button" onClick={() => onSelect?.([140.8761, -301.6849])}>
        Cliquer sur la carte
      </button>
    </div>
  ),
}))

// Les fenêtres de Base UI réagissent aux événements de pointeur complets.
function click(element: HTMLElement) {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

function Opener({
  initialPosition,
  onSave,
}: {
  initialPosition: GtaPosition | null
  onSave: (position: GtaPosition) => void
}) {
  const { open } = useModalController()
  return (
    <button
      type="button"
      onClick={() =>
        open({
          components: (
            <PropertyLocationModal
              initialPosition={initialPosition}
              onSave={onSave}
            />
          ),
          size: "lg",
          disablePointerDismissal: true,
        })
      }
    >
      Ouvrir
    </button>
  )
}

async function setup(initialPosition: GtaPosition | null = null) {
  const onSave = vi.fn()
  render(
    <ModalProvider>
      <Opener initialPosition={initialPosition} onSave={onSave} />
    </ModalProvider>
  )
  click(screen.getByRole("button", { name: "Ouvrir" }))
  const dialog = await screen.findByRole("dialog", { name: "Coordonnées GPS" })
  return { onSave, dialog }
}

const field = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole("textbox", { name })
const map = (dialog: HTMLElement) =>
  within(dialog).getByRole("region", {
    name: "Carte : cliquez pour placer le repère",
  })
const confirm = (dialog: HTMLElement) =>
  within(dialog).getByRole("button", { name: "Valider la position" })

describe("PropertyLocationModal", () => {
  test("titre, consigne, carte avec ses boutons de zoom, deux coordonnées et le rappel", async () => {
    const { dialog } = await setup([-1265.42, -812.77])

    expect(
      within(dialog).getByText("Placez le repère à l'emplacement exact du bien")
    ).toBeInTheDocument()
    expect(map(dialog)).toHaveAttribute("data-controls", "true")
    expect(map(dialog)).toHaveTextContent("[[-1265.42,-812.77]]")
    expect(field(dialog, "Coordonnée X")).toHaveValue("-1265.42")
    expect(field(dialog, "Coordonnée Y")).toHaveValue("-812.77")
    expect(
      within(dialog).getByText(
        "Cliquez sur la carte pour déplacer le repère, ou saisissez les valeurs à la main."
      )
    ).toBeInTheDocument()
  })

  test("sans position, la carte n'a pas de repère et « Valider la position » est désactivé", async () => {
    const { dialog } = await setup()

    expect(map(dialog)).toHaveTextContent("[]")
    expect(confirm(dialog)).toBeDisabled()
  })

  test("un clic sur la carte pose le repère et remplit les champs, sans arrondir la position", async () => {
    const { dialog } = await setup()

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cliquer sur la carte" })
    )

    // Les champs montrent trois décimales au plus ; la position, elle, reste entière.
    expect(field(dialog, "Coordonnée X")).toHaveValue("140.876")
    expect(field(dialog, "Coordonnée Y")).toHaveValue("-301.685")
    expect(map(dialog)).toHaveTextContent("[[140.8761,-301.6849]]")
    expect(confirm(dialog)).toBeEnabled()
  })

  test("une saisie à la main déplace le repère", async () => {
    const { dialog } = await setup([-1265.42, -812.77])

    const x = field(dialog, "Coordonnée X")
    fireEvent.change(x, { target: { value: "-75" } })
    fireEvent.blur(x)

    await waitFor(() =>
      expect(map(dialog)).toHaveTextContent("[[-75,-812.77]]")
    )
  })

  test("« Valider la position » remet la position à la page et ferme la fenêtre", async () => {
    const { dialog, onSave } = await setup()
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cliquer sur la carte" })
    )

    click(confirm(dialog))

    expect(onSave).toHaveBeenCalledWith([140.8761, -301.6849])
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
  })

  test("le formulaire de la fenêtre ne laisse pas le navigateur refuser une décimale", async () => {
    const { dialog } = await setup()

    // Le champ de Base UI rend un `<input type="number" step="1">` caché : sans `noValidate`, le
    // navigateur refuserait « 140.87 » (« les deux valeurs valides les plus proches sont 140 et 141 »).
    expect(dialog.querySelector("form")).toHaveAttribute("novalidate")
  })

  test("« Annuler » ferme sans rien remettre", async () => {
    const { dialog, onSave } = await setup([-1265.42, -812.77])
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cliquer sur la carte" })
    )

    click(within(dialog).getByRole("button", { name: "Annuler" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onSave).not.toHaveBeenCalled()
  })
})
