"use client"

import { useEffect, useRef, useState } from "react"

import { revokePhotoUrl } from "@/components/shared/PhotoUploader/photo-rules"
import type { PhotoItem } from "@/components/shared/PhotoUploader/types"
import type { Decorator } from "@/features/decorators/dto/schema"

import type { WorksChanges } from "./use-decorator-mutation"
import { useFetchDecoratorWorks } from "./use-fetch-decorator-works"

// Les réalisations en cours de saisie dans le formulaire (4ᵉ étape). L'état vit ici, pas dans l'étape : il survit
// quand on passe d'une étape à l'autre. Rien ne part avant l'envoi du formulaire.
//
// En modification, la liste est **relue** à l'ouverture avant d'être modifiable : l'enregistrement la remplace en
// entier, une liste en cache effacerait les images ajoutées par quelqu'un d'autre.
export function useDecoratorFormWorks({
  decorator,
  enabled,
}: {
  decorator?: Decorator
  // Sans `decorator:update-works`, il n'y a pas d'étape : rien n'est lu ni envoyé.
  enabled: boolean
}) {
  const isEdit = decorator !== undefined
  const { data, error, isFetching, isFetchedAfterMount, refetch } =
    useFetchDecoratorWorks(decorator?.id ?? "", {
      fresh: true,
      enabled: enabled && isEdit,
    })

  // Les ids enregistrés à l'ouverture ; `null` tant que la liste d'une fiche n'est pas relue.
  const [saved, setSaved] = useState<string[] | null>(isEdit ? null : [])
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  if (saved === null && data && isFetchedAfterMount && !isFetching && !error) {
    setSaved(data.map((work) => work.id))
    setPhotos(data.map(({ id, name, url }) => ({ id, name, url })))
  }

  // Les images déjà envoyées, pour ne pas les renvoyer après un échec.
  const [uploaded] = useState(() => new Map<string, string>())

  // Les aperçus locaux sont libérés à la fermeture de la fenêtre.
  const latest = useRef(photos)
  useEffect(() => {
    latest.current = photos
  })
  useEffect(() => () => latest.current.forEach(revokePhotoUrl), [])

  return {
    photos,
    setPhotos,
    isReady: saved !== null,
    error: saved === null && !isFetching ? error : null,
    retry: () => void refetch(),
    // Ce qu'il faut enregistrer ; `undefined` si rien n'a changé.
    getChanges: (): WorksChanges | undefined => {
      if (!enabled || saved === null) return undefined
      const isDirty =
        photos.length !== saved.length ||
        photos.some((photo, index) => photo.id !== saved[index])
      return isDirty ? { items: photos, uploaded } : undefined
    },
  }
}

export type DecoratorFormWorks = ReturnType<typeof useDecoratorFormWorks>
