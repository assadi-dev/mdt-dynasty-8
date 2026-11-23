import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { forwardRef, useImperativeHandle } from "react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import { SQUARE_ASPECT_RATIO, usePhotoCropper } from "@/hooks/use-photo-cropper"

import { PhotoCropperField } from "../photo-cropper-field"

// jsdom n'a ni canevas ni mesure d'élément : le recadrage est simulé, il expose les mêmes méthodes.
const cropperApi = vi.hoisted(() => ({
  rotateImage: vi.fn(),
  zoomImage: vi.fn(),
  reset: vi.fn(),
  getCanvas: vi.fn(),
}))
const previewApi = vi.hoisted(() => ({ update: vi.fn() }))

vi.mock("react-advanced-cropper/dist/style.css", () => ({}))
vi.mock("react-advanced-cropper", () => ({
  Cropper: forwardRef<
    typeof cropperApi,
    { src: string; stencilProps: { aspectRatio: number } }
  >(function CropperStub({ src, stencilProps }, ref) {
    useImperativeHandle(ref, () => cropperApi)
    return (
      <div
        data-testid="cropper"
        data-src={src}
        data-ratio={stencilProps.aspectRatio}
      />
    )
  }),
  CropperPreview: forwardRef<typeof previewApi>(function PreviewStub(_, ref) {
    useImperativeHandle(ref, () => previewApi)
    return <div data-testid="preview" />
  }),
}))

let counter = 0
beforeEach(() => {
  counter = 0
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => `blob:photo-${++counter}`),
      revokeObjectURL: vi.fn(),
    })
  )
})
afterEach(() => vi.clearAllMocks())

const image = (name = "portrait.png", type = "image/png") =>
  new File(["x"], name, { type })

function Harness({
  disabled,
  aspectRatio,
  onController,
}: {
  disabled?: boolean
  aspectRatio?: number
  onController?: (controller: ReturnType<typeof usePhotoCropper>) => void
}) {
  const controller = usePhotoCropper({ aspectRatio })
  onController?.(controller)
  return (
    <PhotoCropperField
      controller={controller}
      disabled={disabled}
      placeholder={<p>Pas de photo pour l&apos;instant</p>}
    />
  )
}

// La zone de dépôt est celle des photos d'un bien : un bouton nommé par son titre.
const zone = () =>
  screen.getByRole("button", { name: PHOTO_CROPPER.dropzone.title })
const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!
const drop = (...files: File[]) =>
  fireEvent.drop(zone(), { dataTransfer: { files } })
const paste = (target: Element | Document, files: File[]) =>
  fireEvent.paste(target, { clipboardData: { files } })

// Le fichier passe par Uppy, qui répond après coup (largement : son premier passage est lent quand toute la
// suite de tests tourne en parallèle).
const INTAKE_TIMEOUT = 5000
const cropper = () =>
  screen.findByTestId("cropper", {}, { timeout: INTAKE_TIMEOUT })
const alert = () => screen.findByRole("alert", {}, { timeout: INTAKE_TIMEOUT })

describe("sans photo choisie", () => {
  test("la zone des photos d'un bien : titre, indication de collage, formats et taille, et le contenu de l'écran dessous", () => {
    render(<Harness />)

    expect(zone()).toBeInTheDocument()
    expect(screen.getByText(PHOTO_CROPPER.dropzone.paste)).toBeInTheDocument()
    expect(
      screen.getByText("JPG · PNG · WebP · AVIF · 5 Mo maximum")
    ).toBeInTheDocument()
    expect(screen.getByText("Pas de photo pour l'instant")).toBeInTheDocument()
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
  })

  test("le contour est pointillé, doré, sur 168 px : l'habillage des photos d'un bien, en pointillés", () => {
    render(<Harness />)

    const classes = zone().className
    expect(classes).toContain("border-dashed")
    expect(classes).toContain("border-primary-edge")
    expect(classes).toContain("h-[168px]")
    expect(classes).not.toContain("border-solid")
  })

  test("la zone se atteint au clavier (bouton focusable) et le sélecteur n'accepte que les formats de l'envoi", () => {
    render(<Harness />)

    expect(zone()).toHaveAttribute("tabindex", "0")
    expect(fileInput().accept).toBe(
      "image/jpeg, image/png, image/webp, image/avif"
    )
  })

  test("choisir un fichier ouvre le recadrage 3:4 sur cette photo", async () => {
    render(<Harness />)
    fireEvent.change(fileInput(), { target: { files: [image()] } })

    const shown = await cropper()
    expect(shown).toHaveAttribute("data-src", "blob:photo-1")
    expect(shown).toHaveAttribute("data-ratio", "0.75")
    expect(
      screen.queryByRole("button", { name: PHOTO_CROPPER.dropzone.title })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText("Pas de photo pour l'instant")
    ).not.toBeInTheDocument()
  })

  test("déposer un fichier sur la zone le choisit", async () => {
    render(<Harness />)
    drop(image("depose.png"))

    await cropper()
    expect(screen.getByText("depose.png")).toBeInTheDocument()
  })

  test("plusieurs fichiers déposés : le premier est pris, les autres ignorés sans erreur", async () => {
    render(<Harness />)
    drop(image("premiere.png"), image("seconde.png"))

    await cropper()
    expect(screen.getByText("premiere.png")).toBeInTheDocument()
    expect(screen.queryByText("seconde.png")).not.toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  test("coller une image dans la zone (Ctrl / ⌘ + V) la choisit ; un collage sans fichier est ignoré", async () => {
    render(<Harness />)

    paste(zone(), [])
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()

    paste(zone(), [image("collee.png")])
    await cropper()
    expect(screen.getByText("collee.png")).toBeInTheDocument()
  })

  test("un collage ailleurs que dans la zone ne fait rien : comme les photos d'un bien, la zone doit avoir le focus", () => {
    render(<Harness />)
    paste(document, [image("collee.png")])
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
  })

  test("un format refusé s'écrit sous la zone, colore son contour et laisse le choix", async () => {
    render(<Harness />)
    drop(image("animation.gif", "image/gif"))

    const shown = await alert()
    expect(shown).toHaveTextContent(PHOTO_CROPPER.error.type)
    expect(zone()).toHaveAttribute("data-invalid")
    expect(zone()).toHaveAttribute("aria-describedby", shown.id)
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
  })

  test("un fichier trop lourd est refusé en disant la limite", async () => {
    render(<Harness />)
    const heavy = image("lourde.png")
    Object.defineProperty(heavy, "size", { value: 6 * 1024 * 1024 })
    drop(heavy)

    expect(await alert()).toHaveTextContent("L'image dépasse 5 Mo.")
  })

  test("un nouveau choix efface le refus précédent", async () => {
    render(<Harness />)
    drop(image("animation.gif", "image/gif"))
    await alert()

    drop(image("bonne.png"))
    await cropper()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})

describe("avec une photo choisie", () => {
  const open = async () => {
    render(<Harness />)
    drop(image("portrait.png"))
    await cropper()
  }

  test("le recadrage, sa pastille de format, l'aperçu et le nom du fichier", async () => {
    await open()

    expect(screen.getByTestId("cropper")).toBeInTheDocument()
    expect(screen.getByText(PHOTO_CROPPER.ratio)).toBeInTheDocument()
    expect(screen.getByTestId("preview")).toBeInTheDocument()
    expect(screen.getByText(PHOTO_CROPPER.preview.title)).toBeInTheDocument()
    expect(screen.getByText("portrait.png")).toBeInTheDocument()
  })

  test("un cadre carré (photo de profil d'un employé) : recadrage 1:1 et pastille « Carré 1:1 »", async () => {
    render(<Harness aspectRatio={SQUARE_ASPECT_RATIO} />)
    drop(image("profil.png"))

    expect(await cropper()).toHaveAttribute("data-ratio", "1")
    expect(screen.getByText(PHOTO_CROPPER.ratioSquare)).toBeInTheDocument()
    expect(screen.queryByText(PHOTO_CROPPER.ratio)).not.toBeInTheDocument()
  })

  test("les outils agissent sur le recadrage : pivoter, zoom +/−, réinitialiser", async () => {
    await open()

    fireEvent.click(
      screen.getByRole("button", { name: PHOTO_CROPPER.tools.rotate })
    )
    fireEvent.click(
      screen.getByRole("button", { name: PHOTO_CROPPER.tools.zoomIn })
    )
    fireEvent.click(
      screen.getByRole("button", { name: PHOTO_CROPPER.tools.zoomOut })
    )
    fireEvent.click(
      screen.getByRole("button", { name: PHOTO_CROPPER.tools.reset })
    )

    expect(cropperApi.rotateImage).toHaveBeenCalledWith(90)
    expect(cropperApi.zoomImage).toHaveBeenCalledTimes(2)
    expect(cropperApi.reset).toHaveBeenCalledTimes(1)
  })

  test("« Retirer la photo » revient à la zone de dépôt", async () => {
    await open()
    fireEvent.click(screen.getByRole("button", { name: PHOTO_CROPPER.remove }))

    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
    expect(zone()).toBeInTheDocument()
  })

  test("le recadrage demandé par le contrôleur vient du recadrage affiché", async () => {
    let controller!: ReturnType<typeof usePhotoCropper>
    render(<Harness onController={(value) => (controller = value)} />)
    drop(image("portrait.png"))
    await cropper()
    cropperApi.getCanvas.mockReturnValue({
      toBlob: (callback: (blob: Blob) => void) =>
        callback(new Blob(["jpeg"], { type: "image/jpeg" })),
    })

    const cropped = await controller.crop()

    expect(cropped?.name).toBe("portrait.jpg")
    expect(cropperApi.getCanvas).toHaveBeenCalledTimes(1)
  })
})

describe("en lecture seule (`disabled`)", () => {
  test("la zone est marquée désactivée ; un dépôt, un choix et un collage sont ignorés", async () => {
    render(<Harness disabled />)

    expect(zone()).toHaveAttribute("aria-disabled", "true")
    drop(image("depose.png"))
    fireEvent.change(fileInput(), { target: { files: [image("choisie.png")] } })
    paste(zone(), [image("collee.png")])

    // Uppy répond après coup : on laisse passer ses événements avant de constater qu'il n'y a rien.
    await waitFor(() =>
      expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
    )
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})
