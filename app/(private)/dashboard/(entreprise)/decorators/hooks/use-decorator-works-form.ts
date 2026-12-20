"use client"

import { useEffect, useRef, useState } from "react"

import { revokePhotoUrl } from "@/components/shared/PhotoUploader/photo-rules"
import type { PhotoItem } from "@/components/shared/PhotoUploader/types"
import type { DecoratorWork } from "@/features/decorators/dto/schema"
import { useModalLock } from "@/hooks/use-modal-lock"

import { useDecoratorMutation } from "./use-decorator-mutation"

// La liste des réalisations en cours de modification : les images enregistrées, puis celles qu'on ajoute (aperçu
// local). Rien ne part avant « Enregistrer » : revenir en arrière n'envoie ni n'efface rien.
export function useDecoratorWorksForm({
  decoratorId,
  works,
  onSaved,
}: {
  decoratorId: string
  // La liste enregistrée à l'ouverture ; les lectures suivantes ne remplacent pas la saisie.
  works: DecoratorWork[]
  onSaved: () => void
}) {
  const { updateWorks } = useDecoratorMutation()
  const [initial] = useState(() => works.map((work) => work.id))
  const [photos, setPhotos] = useState<PhotoItem[]>(() =>
    works.map(({ id, name, url }) => ({ id, name, url }))
  )
  const [isWaiting, setWaiting] = useState(false)
  // Les images déjà envoyées, pour ne pas les renvoyer après un échec.
  const uploaded = useRef(new Map<string, string>())

  // Les aperçus locaux sont libérés en quittant l'écran.
  const latest = useRef(photos)
  useEffect(() => {
    latest.current = photos
  })
  useEffect(() => () => latest.current.forEach(revokePhotoUrl), [])

  const isBusy = isWaiting || updateWorks.isPending
  useModalLock(isBusy)

  const isDirty =
    photos.length !== initial.length ||
    photos.some((photo, index) => photo.id !== initial[index])

  return {
    photos,
    setPhotos,
    isDirty,
    isBusy,
    isPending: updateWorks.isPending,
    setWaiting,
    // La fiche ne revient qu'à la réussite : sur un échec, la saisie reste.
    save: () =>
      updateWorks.mutate(
        { id: decoratorId, works: photos, uploaded: uploaded.current },
        { onSuccess: onSaved }
      ),
  }
}
