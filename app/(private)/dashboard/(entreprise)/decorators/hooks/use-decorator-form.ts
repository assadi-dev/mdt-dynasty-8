"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm, type FieldPath } from "react-hook-form"

import { DECORATOR } from "@/constants/decorator"
import {
  decoratorFormSchema,
  type Decorator,
  type DecoratorForm,
  type DecoratorFormDto,
} from "@/features/decorators/dto/schema"
import { useFormSteps } from "@/hooks/use-form-steps"
import { usePhotoCropper } from "@/hooks/use-photo-cropper"
import { userFacingMessage } from "@/lib/http-error-message"

import {
  toCreateDecoratorDto,
  toDecoratorChanges,
  toDecoratorFormDefaults,
} from "../services/decorators.utils"
import { useDecoratorFormWorks } from "./use-decorator-form-works"
import { useDecoratorMutation } from "./use-decorator-mutation"

// Les champs de chaque étape : « Suivant » ne valide que ceux de l'étape affichée. La photo et les réalisations
// n'ont pas de champ : elles sont facultatives et ne se valident pas. La dernière n'existe qu'avec le droit de
// modifier les réalisations.
export const DECORATOR_FORM_STEPS = [
  ["lastName", "firstName", "phone", "email"],
  ["experience", "averageCreationTime", "decorationType"],
  [],
  [],
] as const satisfies readonly (readonly FieldPath<DecoratorFormDto>[])[]

const PHOTO_STEP = 2

// Le formulaire d'ajout (sans `decorator`) et de modification (avec) d'un décorateur, en quatre étapes : identité
// et contact, profil de décoration, photo, réalisations (avec `decorator:update-works`, sinon trois). Le schéma est celui de la feature (une seule source de vérité avec
// l'API), sauf le téléphone : le champ ne saisit que ce qui suit « 555- ».
//  - ajout : « Suivant » valide l'étape, les pastilles ramènent en arrière ; la photo choisie est recadrée puis
//    envoyée avec la création (`create`) ;
//  - modification : le formulaire part de la fiche, toutes les étapes sont atteintes (les pastilles mènent
//    directement à l'une d'elles). À l'envoi, seuls les champs modifiés partent (`PATCH /decorator/[id]`), puis
//    la photo si elle a changé : nouvelle photo recadrée, ou retirée, puis les réalisations si elles ont changé.
//    Rien n'a changé : la fenêtre se ferme sans requête.
// La photo se recadre dans son étape : la quitter la recadre aussitôt et retient le cadrage, la recadreuse
// disparaissant avec l'étape.
// Le toast part de la mutation ; la fenêtre ne se ferme qu'à la réussite (`onSuccess`).
export function useDecoratorForm({
  decorator,
  withWorks,
  onSuccess,
}: {
  decorator?: Decorator
  // La 4ᵉ étape (`decorator:update-works`).
  withWorks: boolean
  onSuccess: () => void
}) {
  const { create, update } = useDecoratorMutation()
  const isEdit = decorator !== undefined
  // L'instantané du décorateur à l'ouverture : la liste peut se recharger pendant la saisie sans écraser ce que
  // l'utilisateur tape, et c'est par rapport à lui que « modifié » se juge.
  const [initial] = useState(() => toDecoratorFormDefaults(decorator))

  const form = useForm<DecoratorFormDto, unknown, DecoratorForm>({
    resolver: zodResolver(decoratorFormSchema),
    defaultValues: initial,
  })

  const photo = usePhotoCropper()
  // Modification : la photo actuelle sera retirée à l'enregistrement.
  const [isPhotoRemoved, setPhotoRemoved] = useState(false)
  // Le recadrage de la photo choisie précède l'envoi : le bouton reste pris pendant ce temps.
  const [isCropping, setCropping] = useState(false)
  // La photo recadrée en quittant son étape.
  const [keptPhoto, setKeptPhoto] = useState<File | null>(null)
  const works = useDecoratorFormWorks({ decorator, enabled: withWorks })

  // `false` si le recadrage échoue : on reste sur l'étape, qui le dit.
  const keepPhoto = async () => {
    if (!photo.source) return true
    const file = await photo.keep()
    setKeptPhoto(file)
    return file !== null
  }

  const count = DECORATOR_FORM_STEPS.length - (withWorks ? 0 : 1)
  const steps = useFormSteps({
    count,
    validateStep: (index) =>
      index === PHOTO_STEP
        ? keepPhoto()
        : form.trigger([...DECORATOR_FORM_STEPS[index]]),
    initialReached: isEdit ? count - 1 : 0,
  })

  // Le refus du serveur à l'envoi : son message quand c'est un refus (4xx, écrit pour l'utilisateur), sinon un
  // texte générique, jamais de détail technique.
  const failure = isEdit ? update : create
  const serverError = failure.error
    ? (userFacingMessage(failure.error) ??
      (isEdit ? DECORATOR.error.update : DECORATOR.error.create))
    : null

  // Changer d'étape ne garde pas le refus du serveur, qui appartient à l'envoi précédent.
  const goTo = (index: number) => {
    create.reset()
    update.reset()
    if (steps.current !== PHOTO_STEP || index === PHOTO_STEP || !photo.source) {
      return steps.goTo(index)
    }
    void keepPhoto().then((kept) => {
      if (kept) steps.goTo(index)
    })
  }

  const submit = form.handleSubmit(
    async (values) => {
      // La photo choisie : recadrée ici si son étape est affichée, sinon celle gardée en la quittant. `null` si le
      // recadrage échoue (le message s'affiche sous le champ).
      setCropping(true)
      const cropped = !photo.source
        ? undefined
        : steps.current === PHOTO_STEP
          ? await photo.crop()
          : keptPhoto
      setCropping(false)
      if (cropped === null) return steps.goTo(PHOTO_STEP)
      const newWorks = works.getChanges()

      if (!decorator) {
        return create.mutate(
          {
            fields: toCreateDecoratorDto(values),
            photo: cropped,
            works: newWorks,
          },
          { onSuccess }
        )
      }
      // `File` : nouvelle photo ; `null` : retirée ; `undefined` : inchangée.
      const newPhoto = cropped ?? (isPhotoRemoved ? null : undefined)
      const fields = toDecoratorChanges(values, initial)
      if (!fields && newPhoto === undefined && !newWorks) return onSuccess()
      update.mutate(
        { id: decorator.id, fields, photo: newPhoto, works: newWorks },
        { onSuccess }
      )
    },
    // Une erreur dans une étape précédente (ne devrait pas arriver : « Suivant » l'a validée, sauf en
    // modification où l'on saute d'une étape à l'autre) y ramène, pour que son message soit visible.
    (errors) => {
      const firstInvalid = DECORATOR_FORM_STEPS.findIndex((fields) =>
        fields.some((field) => field in errors)
      )
      if (firstInvalid !== -1) goTo(firstInvalid)
    }
  )

  // L'envoi du formulaire (Entrée dans un champ) : à la dernière étape seulement ; avant, il passe à l'étape
  // suivante. Aucun bouton n'est `submit` : « Ajouter le décorateur » appelle `submit`.
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (steps.isLast) return submit()
    return steps.next()
  }

  return {
    form,
    isEdit,
    steps: { ...steps, goTo },
    onSubmit,
    submit,
    photo,
    works,
    // La photo actuelle du décorateur (modification), tant qu'elle n'est pas retirée.
    currentPhotoUrl: isEdit && !isPhotoRemoved ? decorator.photoUrl : null,
    isPhotoRemoved,
    removeCurrentPhoto: () => setPhotoRemoved(true),
    keepCurrentPhoto: () => setPhotoRemoved(false),
    isPending: failure.isPending || isCropping,
    serverError,
  }
}
