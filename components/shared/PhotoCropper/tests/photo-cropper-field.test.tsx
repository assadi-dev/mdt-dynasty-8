import { act, fireEvent, render, screen } from "@testing-library/react"
import { forwardRef, useImperativeHandle } from "react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import { usePhotoCropper } from "@/hooks/use-photo-cropper"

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
  onController,
}: {
  disabled?: boolean
  onController?: (controller: ReturnType<typeof usePhotoCropper>) => void
}) {
  const controller = usePhotoCropper()
  onController?.(controller)
  return (
    <PhotoCropperField
      controller={controller}
      disabled={disabled}
      placeholder={<p>Pas de photo pour l&apos;instant</p>}
    />
  )
}

const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!
const choose = (file: File) =>
  fireEvent.change(fileInput(), { target: { files: [file] } })

describe("sans photo choisie", () => {
  test("le bandeau de dépôt, « Parcourir » et le contenu de l'écran dessous", () => {
    render(<Harness />)

    expect(screen.getByText(PHOTO_CROPPER.dropzone.title)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: PHOTO_CROPPER.dropzone.browse })
    ).toBeEnabled()
    expect(screen.getByText("Pas de photo pour l'instant")).toBeInTheDocument()
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
  })

  test("le sélecteur de fichiers n'accepte que les formats de l'envoi", () => {
    render(<Harness />)
    expect(fileInput().accept).toBe(
      "image/jpeg,image/png,image/webp,image/avif"
    )
  })

  test("choisir un fichier ouvre le recadrage 3:4 sur cette photo", () => {
    render(<Harness />)
    choose(image())

    const cropper = screen.getByTestId("cropper")
    expect(cropper).toHaveAttribute("data-src", "blob:photo-1")
    expect(cropper).toHaveAttribute("data-ratio", "0.75")
    expect(
      screen.queryByText(PHOTO_CROPPER.dropzone.title)
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText("Pas de photo pour l'instant")
    ).not.toBeInTheDocument()
  })

  test("déposer un fichier sur le bandeau le choisit", () => {
    render(<Harness />)
    const dropzone = screen.getByRole("group", {
      name: PHOTO_CROPPER.dropzone.title,
    })
    fireEvent.drop(dropzone, { dataTransfer: { files: [image("depose.png")] } })

    expect(screen.getByTestId("cropper")).toBeInTheDocument()
    expect(screen.getByText("depose.png")).toBeInTheDocument()
  })

  test("coller une image (Ctrl / ⌘ + V) la choisit ; un autre collage est ignoré", () => {
    render(<Harness />)

    const text = new Event("paste", { cancelable: true })
    Object.assign(text, { clipboardData: { files: [] } })
    document.dispatchEvent(text)
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()

    const paste = new Event("paste", { cancelable: true })
    Object.assign(paste, { clipboardData: { files: [image("collee.png")] } })
    act(() => {
      document.dispatchEvent(paste)
    })

    expect(paste.defaultPrevented).toBe(true)
    expect(screen.getByTestId("cropper")).toBeInTheDocument()
  })

  test("un format refusé s'écrit sous le champ et laisse le bandeau", () => {
    render(<Harness />)
    choose(image("animation.gif", "image/gif"))

    expect(screen.getByRole("alert")).toHaveTextContent(
      PHOTO_CROPPER.error.type
    )
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
    expect(screen.getByText(PHOTO_CROPPER.dropzone.title)).toBeInTheDocument()
  })
})

describe("avec une photo choisie", () => {
  const open = () => {
    render(<Harness />)
    choose(image("portrait.png"))
  }

  test("le recadrage, sa pastille de format, l'aperçu et le nom du fichier", () => {
    open()

    expect(screen.getByTestId("cropper")).toBeInTheDocument()
    expect(screen.getByText(PHOTO_CROPPER.ratio)).toBeInTheDocument()
    expect(screen.getByTestId("preview")).toBeInTheDocument()
    expect(screen.getByText(PHOTO_CROPPER.preview.title)).toBeInTheDocument()
    expect(screen.getByText("portrait.png")).toBeInTheDocument()
  })

  test("les outils agissent sur le recadrage : pivoter, zoom +/−, réinitialiser", () => {
    open()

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

  test("« Retirer la photo » revient au bandeau de dépôt", () => {
    open()
    fireEvent.click(screen.getByRole("button", { name: PHOTO_CROPPER.remove }))

    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
    expect(screen.getByText(PHOTO_CROPPER.dropzone.title)).toBeInTheDocument()
  })

  test("le recadrage demandé par le contrôleur vient du recadrage affiché", async () => {
    let controller!: ReturnType<typeof usePhotoCropper>
    render(<Harness onController={(value) => (controller = value)} />)
    choose(image("portrait.png"))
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
  test("« Parcourir » est désactivé et un collage est ignoré", () => {
    render(<Harness disabled />)

    expect(
      screen.getByRole("button", { name: PHOTO_CROPPER.dropzone.browse })
    ).toBeDisabled()
    const paste = new Event("paste", { cancelable: true })
    Object.assign(paste, { clipboardData: { files: [image()] } })
    document.dispatchEvent(paste)
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
  })
})
