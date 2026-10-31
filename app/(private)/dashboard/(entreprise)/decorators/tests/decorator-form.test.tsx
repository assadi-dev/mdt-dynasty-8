import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { forwardRef, useImperativeHandle } from "react"
import { beforeEach, describe, expect, test, vi } from "vitest"

import { DECORATOR } from "@/constants/decorator"
import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import { Conflict } from "@/core/http/http-errors"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toast } from "@/lib/toaster"

import { DecoratorForm } from "../components/form/decorator-form"
import {
  createDecoratorApi,
  updateDecoratorApi,
  updateDecoratorPhotoApi,
  uploadDecoratorPhotoApi,
} from "../services/decorators.api"

vi.mock("../services/decorators.api", () => ({
  createDecoratorApi: vi.fn(),
  updateDecoratorApi: vi.fn(),
  updateDecoratorPhotoApi: vi.fn(),
  uploadDecoratorPhotoApi: vi.fn(),
  removeDecoratorApi: vi.fn(),
  removeDecoratorsApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

// jsdom n'a ni canevas ni mesure d'élément : le recadrage est simulé, il expose les mêmes méthodes.
const cropperApi = vi.hoisted(() => ({
  rotateImage: vi.fn(),
  zoomImage: vi.fn(),
  reset: vi.fn(),
  getCanvas: vi.fn(),
}))
vi.mock("react-advanced-cropper/dist/style.css", () => ({}))
vi.mock("react-advanced-cropper", () => ({
  Cropper: forwardRef<typeof cropperApi, { src: string }>(function Stub(
    { src },
    ref
  ) {
    useImperativeHandle(ref, () => cropperApi)
    return <div data-testid="cropper" data-src={src} />
  }),
  CropperPreview: forwardRef<{ update: () => void }>(function Preview(_, ref) {
    useImperativeHandle(ref, () => ({ update: vi.fn() }))
    return <div data-testid="preview" />
  }),
}))

const create = vi.mocked(createDecoratorApi)
const update = vi.mocked(updateDecoratorApi)
const updatePhoto = vi.mocked(updateDecoratorPhotoApi)
const upload = vi.mocked(uploadDecoratorPhotoApi)

const ROSE: Decorator = {
  id: "d1",
  firstName: "Rose",
  lastName: "De Bellombre",
  phone: "555-2901",
  email: "rosedebellombr@mail.fb",
  experience: "Amateur",
  averageCreationTime: "Quelques heures / Jours",
  decorationType: "Tout style",
  photoId: "media-1",
  photoUrl: "/api/v1/media?key=photos/decorators/1.jpg",
  createdAt: new Date("2026-10-01T10:00:00Z"),
  updatedAt: new Date("2026-10-02T10:00:00Z"),
}
const NO_PHOTO: Decorator = { ...ROSE, photoId: null, photoUrl: null }

const ALL = { canUpdate: true, canUpdatePhoto: true }

function renderForm({
  decorator,
  abilities = ALL,
}: {
  decorator?: Decorator
  abilities?: { canUpdate: boolean; canUpdatePhoto: boolean }
} = {}) {
  const onSuccess = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <DecoratorForm
        decorator={decorator}
        abilities={abilities}
        onSuccess={onSuccess}
      />
    </QueryClientProvider>
  )
  return { onSuccess }
}

// Un libellé obligatoire est suivi d'un astérisque : on le cherche par son début.
const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`))
const type = (label: string, value: string) =>
  fireEvent.change(field(label), { target: { value } })
const button = (name: string) => screen.getByRole("button", { name })
const pastille = (index: 0 | 1 | 2) => button(DECORATOR.form.steps.names[index])

let counter = 0
beforeEach(() => {
  vi.resetAllMocks()
  counter = 0
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => `blob:photo-${++counter}`),
      revokeObjectURL: vi.fn(),
    })
  )
})

// Le fichier passe par Uppy (porte d'entrée de la zone), qui répond après coup : on attend le recadrage, ou, si
// le fichier est refusé, l'alerte qui dit pourquoi.
// Large : le premier passage par Uppy est lent quand toute la suite de tests tourne en parallèle.
const INTAKE_TIMEOUT = 5000

async function waitForIntake() {
  await waitFor(
    () =>
      expect(
        screen.queryByTestId("cropper") ?? screen.queryByRole("alert")
      ).not.toBeNull(),
    { timeout: INTAKE_TIMEOUT }
  )
}

const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!
const choosePhoto = async (name = "portrait.png", type = "image/png") => {
  fireEvent.change(fileInput(), {
    target: { files: [new File(["x"], name, { type })] },
  })
  await waitForIntake()
}
const croppedBlob = () =>
  cropperApi.getCanvas.mockReturnValue({
    toBlob: (callback: (blob: Blob) => void) =>
      callback(new Blob(["jpeg"], { type: "image/jpeg" })),
  })

async function fillIdentity() {
  type("Nom", "De Bellombre")
  type("Prénom", "Rose")
  fireEvent.click(button(DECORATOR.button.next))
  await screen.findByLabelText(new RegExp(`^${DECORATOR.form.experience}`))
}

describe("ajout : les trois étapes", () => {
  test("commence à l'étape 1 : nom, prénom, téléphone et email ; ni « Retour » ni photo", () => {
    renderForm()

    expect(field("Nom")).toBeInTheDocument()
    expect(field("Prénom")).toBeInTheDocument()
    expect(field(DECORATOR.form.phone)).toBeInTheDocument()
    expect(field(DECORATOR.form.email)).toBeInTheDocument()
    expect(pastille(0)).toHaveAttribute("aria-current", "step")
    expect(
      screen.queryByRole("button", { name: DECORATOR.button.back })
    ).not.toBeInTheDocument()
    expect(button(DECORATOR.button.next)).toBeInTheDocument()
  })

  test("le préfixe « 555- » est affiché, la saisie ne garde que les chiffres", () => {
    renderForm()
    expect(screen.getByText("555-")).toBeInTheDocument()
    type(DECORATOR.form.phone, "29-0a1")
    expect(field(DECORATOR.form.phone)).toHaveValue("2901")
  })

  test("« Suivant » valide l'étape : le nom et le prénom manquants sont signalés, on reste sur l'étape", async () => {
    renderForm()
    fireEvent.click(button(DECORATOR.button.next))

    expect(await screen.findByText("Saisissez le nom.")).toBeInTheDocument()
    expect(screen.getByText("Saisissez le prénom.")).toBeInTheDocument()
    expect(pastille(0)).toHaveAttribute("aria-current", "step")
  })

  test("un email mal formé bloque l'étape ; vide, il passe", async () => {
    renderForm()
    type("Nom", "De Bellombre")
    type("Prénom", "Rose")
    type(DECORATOR.form.email, "pas-un-email")
    fireEvent.click(button(DECORATOR.button.next))
    expect(
      await screen.findByText("Adresse email invalide.")
    ).toBeInTheDocument()

    type(DECORATOR.form.email, "")
    fireEvent.click(button(DECORATOR.button.next))
    expect(
      await screen.findByLabelText(new RegExp(`^${DECORATOR.form.experience}`))
    ).toBeInTheDocument()
  })

  test("« Retour » revient à l'étape précédente sans rien perdre", async () => {
    renderForm()
    await fillIdentity()
    type(DECORATOR.form.experience, "Amateur")

    fireEvent.click(button(DECORATOR.button.back))
    expect(await screen.findByLabelText(/^Nom/)).toHaveValue("De Bellombre")

    fireEvent.click(button(DECORATOR.button.next))
    expect(
      await screen.findByLabelText(new RegExp(`^${DECORATOR.form.experience}`))
    ).toHaveValue("Amateur")
  })

  test("en création, les pastilles ne ramènent qu'en arrière", async () => {
    renderForm()
    expect(pastille(1)).toBeDisabled()
    expect(pastille(2)).toBeDisabled()

    await fillIdentity()
    expect(pastille(0)).toBeEnabled()
    expect(pastille(2)).toBeDisabled()

    fireEvent.click(pastille(0))
    expect(await screen.findByLabelText(/^Nom/)).toBeInTheDocument()
  })

  test("l'étape 2 : expérience et temps de création en texte libre, type de décoration avec son aide", async () => {
    renderForm()
    await fillIdentity()

    expect(field(DECORATOR.form.experience)).toBeInTheDocument()
    expect(field(DECORATOR.form.averageCreationTime)).toBeInTheDocument()
    expect(field(DECORATOR.form.decorationType)).toBeInTheDocument()
    expect(
      screen.getByText(DECORATOR.form.decorationTypeHint)
    ).toBeInTheDocument()
  })
})

describe("ajout : la photo est facultative", () => {
  async function toPhotoStep() {
    renderFormAndFill()
    await screen.findByLabelText(/^Nom/)
    await fillIdentity()
    fireEvent.click(button(DECORATOR.button.next))
    await screen.findByText(DECORATOR.form.photo.optional)
  }
  let onSuccess: ReturnType<typeof vi.fn>
  function renderFormAndFill() {
    onSuccess = renderForm().onSuccess
  }

  test("sans photo : les initiales de la saisie, et « Ajouter le décorateur » reste actif", async () => {
    await toPhotoStep()

    expect(screen.getByText("RD")).toBeInTheDocument()
    expect(
      screen.getByText(DECORATOR.form.photo.emptyTitle)
    ).toBeInTheDocument()
    expect(button(DECORATOR.button.submitCreate)).toBeEnabled()
  })

  test("créer sans photo : la fiche part avec le téléphone complété, `photoId: null`, la fenêtre se ferme", async () => {
    create.mockResolvedValue(NO_PHOTO)
    renderFormAndFill()
    type("Nom", "De Bellombre")
    type("Prénom", "Rose")
    type(DECORATOR.form.phone, "2901")
    fireEvent.click(button(DECORATOR.button.next))
    await screen.findByLabelText(new RegExp(`^${DECORATOR.form.experience}`))
    type(DECORATOR.form.experience, "Amateur")
    fireEvent.click(button(DECORATOR.button.next))
    fireEvent.click(
      await screen.findByRole("button", { name: DECORATOR.button.submitCreate })
    )

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(create).toHaveBeenCalledWith({
      firstName: "Rose",
      lastName: "De Bellombre",
      phone: "555-2901",
      email: "",
      experience: "Amateur",
      averageCreationTime: "",
      decorationType: "",
      photoId: null,
    })
    expect(upload).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.create,
    })
  })

  test("avec une photo : recadrage et aperçu, puis envoi du fichier recadré et création avec son média", async () => {
    upload.mockResolvedValue({ id: "media-9" })
    create.mockResolvedValue({ ...NO_PHOTO, photoId: "media-9" })
    await toPhotoStep()
    await choosePhoto("portrait.png")

    expect(screen.getByTestId("cropper")).toHaveAttribute(
      "data-src",
      "blob:photo-1"
    )
    expect(screen.getByTestId("preview")).toBeInTheDocument()
    croppedBlob()
    fireEvent.click(button(DECORATOR.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    const sent = upload.mock.calls[0][0]
    expect(sent).toMatchObject({ name: "portrait.jpg", type: "image/jpeg" })
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ lastName: "De Bellombre", photoId: "media-9" })
    )
  })

  test("un format refusé s'écrit sous le champ et laisse le choix", async () => {
    await toPhotoStep()
    await choosePhoto("animation.gif", "image/gif")

    expect(await screen.findByRole("alert")).toHaveTextContent(
      PHOTO_CROPPER.error.type
    )
    expect(screen.queryByTestId("cropper")).not.toBeInTheDocument()
    expect(button(DECORATOR.button.submitCreate)).toBeEnabled()
  })

  test("« Retirer la photo » choisie : on finit sans photo", async () => {
    create.mockResolvedValue(NO_PHOTO)
    await toPhotoStep()
    await choosePhoto()
    fireEvent.click(button(PHOTO_CROPPER.remove))
    fireEvent.click(button(DECORATOR.button.submitCreate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(upload).not.toHaveBeenCalled()
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ photoId: null })
    )
  })

  test("un recadrage qui échoue : message sous le champ, rien n'est envoyé", async () => {
    await toPhotoStep()
    await choosePhoto()
    cropperApi.getCanvas.mockReturnValue(null)
    fireEvent.click(button(DECORATOR.button.submitCreate))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      PHOTO_CROPPER.error.crop
    )
    expect(upload).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  test("un refus du serveur : l'alerte dit pourquoi, la fenêtre reste ouverte et la saisie aussi", async () => {
    create.mockRejectedValue(new Conflict("Ce décorateur existe déjà."))
    await toPhotoStep()
    fireEvent.click(button(DECORATOR.button.submitCreate))

    expect(
      await screen.findByText("Ce décorateur existe déjà.")
    ).toBeInTheDocument()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith({
      title: DECORATOR.error.create,
      description: "Ce décorateur existe déjà.",
    })
    expect(button(DECORATOR.button.submitCreate)).toBeEnabled()
  })
})

describe("modification", () => {
  test("part de la fiche : champs préremplis, téléphone sans préfixe, toutes les pastilles ouvertes", () => {
    renderForm({ decorator: ROSE })

    expect(field("Nom")).toHaveValue("De Bellombre")
    expect(field("Prénom")).toHaveValue("Rose")
    expect(field(DECORATOR.form.phone)).toHaveValue("2901")
    expect(field(DECORATOR.form.email)).toHaveValue("rosedebellombr@mail.fb")
    expect(pastille(1)).toBeEnabled()
    expect(pastille(2)).toBeEnabled()
  })

  test("une pastille mène directement à l'étape, le dernier bouton est « Enregistrer »", async () => {
    renderForm({ decorator: ROSE })
    fireEvent.click(pastille(2))

    expect(
      await screen.findByText(DECORATOR.form.photo.optional)
    ).toBeInTheDocument()
    expect(button(DECORATOR.button.submitUpdate)).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: DECORATOR.button.submitCreate })
    ).not.toBeInTheDocument()
  })

  test("seuls les champs modifiés partent, sans toucher à la photo", async () => {
    update.mockResolvedValue(ROSE)
    const { onSuccess } = renderForm({ decorator: ROSE })
    type(DECORATOR.form.phone, "1728")
    fireEvent.click(pastille(2))
    fireEvent.click(
      await screen.findByRole("button", { name: DECORATOR.button.submitUpdate })
    )

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(update).toHaveBeenCalledWith("d1", { phone: "555-1728" })
    expect(updatePhoto).not.toHaveBeenCalled()
    expect(upload).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: DECORATOR.success.update,
    })
  })

  test("rien n'a changé : la fenêtre se ferme sans requête", async () => {
    const { onSuccess } = renderForm({ decorator: ROSE })
    fireEvent.click(pastille(2))
    fireEvent.click(
      await screen.findByRole("button", { name: DECORATOR.button.submitUpdate })
    )

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(update).not.toHaveBeenCalled()
    expect(updatePhoto).not.toHaveBeenCalled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("l'étape photo montre la photo actuelle ; la retirer l'annonce, la conserver revient en arrière", async () => {
    renderForm({ decorator: ROSE })
    fireEvent.click(pastille(2))

    expect(
      await screen.findByText(DECORATOR.form.photo.current)
    ).toBeInTheDocument()
    fireEvent.click(button(PHOTO_CROPPER.remove))
    expect(screen.getByText(DECORATOR.form.photo.removed)).toBeInTheDocument()

    fireEvent.click(button(DECORATOR.form.photo.restore))
    expect(screen.getByText(DECORATOR.form.photo.current)).toBeInTheDocument()
  })

  test("retirer la photo : `photo: null` est envoyé, sans rien envoyer au stockage ni toucher aux champs", async () => {
    updatePhoto.mockResolvedValue(NO_PHOTO)
    const { onSuccess } = renderForm({ decorator: ROSE })
    fireEvent.click(pastille(2))
    fireEvent.click(
      await screen.findByRole("button", { name: PHOTO_CROPPER.remove })
    )
    fireEvent.click(button(DECORATOR.button.submitUpdate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(update).not.toHaveBeenCalled()
    expect(upload).not.toHaveBeenCalled()
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: null })
  })

  test("une nouvelle photo remplace l'actuelle : fiche, envoi du fichier recadré, rattachement", async () => {
    update.mockResolvedValue(ROSE)
    upload.mockResolvedValue({ id: "media-2" })
    updatePhoto.mockResolvedValue({ ...ROSE, photoId: "media-2" })
    const { onSuccess } = renderForm({ decorator: ROSE })
    type("Prénom", "Rosalie")
    fireEvent.click(pastille(2))
    await screen.findByText(DECORATOR.form.photo.current)
    await choosePhoto("nouvelle.png")
    croppedBlob()
    fireEvent.click(button(DECORATOR.button.submitUpdate))

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1))
    expect(update).toHaveBeenCalledWith("d1", { firstName: "Rosalie" })
    expect(upload.mock.calls[0][0]).toMatchObject({ name: "nouvelle.jpg" })
    expect(updatePhoto).toHaveBeenCalledWith("d1", { photoId: "media-2" })
  })

  test("sans `decorator:update`, les champs sont en lecture seule", () => {
    renderForm({
      decorator: ROSE,
      abilities: { canUpdate: false, canUpdatePhoto: true },
    })

    expect(field("Nom")).toBeDisabled()
    expect(field("Prénom")).toBeDisabled()
    expect(field(DECORATOR.form.phone)).toBeDisabled()
    expect(field(DECORATOR.form.email)).toBeDisabled()
  })

  test("sans `decorator:update-photo`, l'étape photo est en lecture seule : pas de « Parcourir » actif, pas de retrait", async () => {
    renderForm({
      decorator: ROSE,
      abilities: { canUpdate: true, canUpdatePhoto: false },
    })
    fireEvent.click(pastille(2))

    expect(
      await screen.findByText(DECORATOR.form.photo.readOnly)
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: PHOTO_CROPPER.dropzone.title })
    ).toHaveAttribute("aria-disabled", "true")
    expect(
      screen.queryByRole("button", { name: PHOTO_CROPPER.remove })
    ).not.toBeInTheDocument()
  })

  test("un champ invalide en modification ramène à son étape à l'enregistrement", async () => {
    renderForm({ decorator: ROSE })
    type(DECORATOR.form.email, "pas-un-email")
    fireEvent.click(pastille(2))
    fireEvent.click(
      await screen.findByRole("button", { name: DECORATOR.button.submitUpdate })
    )

    expect(
      await screen.findByText("Adresse email invalide.")
    ).toBeInTheDocument()
    expect(pastille(0)).toHaveAttribute("aria-current", "step")
    expect(update).not.toHaveBeenCalled()
  })
})
