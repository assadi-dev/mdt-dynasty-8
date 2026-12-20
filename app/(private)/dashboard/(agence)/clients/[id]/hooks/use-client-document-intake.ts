"use client"

import Uppy, { type Meta, type UppyFile } from "@uppy/core"
import { useEffectEvent, useId, useLayoutEffect, useState } from "react"

import {
  classifyRejection,
  splitByCapacity,
} from "@/components/shared/PhotoUploader/photo-rules"
import type { PhotoRejection } from "@/components/shared/PhotoUploader/types"
import {
  CLIENT_DOCUMENT_MAX_FILES,
  CLIENT_DOCUMENT_MAX_SIZE,
  CLIENT_DOCUMENT_MIME_TYPES,
} from "@/features/client-documents/dto/schema"

import { toFileKey } from "../services/client-documents.utils"

// Les fichiers d'Uppy, sans métadonnées ni réponse de serveur : il n'y a pas d'envoi par Uppy.
type DroppedFile = UppyFile<Meta, Record<string, never>>

const ACCEPT = Object.keys(CLIENT_DOCUMENT_MIME_TYPES)
const RULES = { accept: ACCEPT, maxFileSize: CLIENT_DOCUMENT_MAX_SIZE }

// L'entrée **multiple** des fichiers d'un document, par Uppy, comme celle des photos d'un bien
// (`usePhotoIntake`, qui ne rend pas les `File` : ici le formulaire les garde pour les envoyer). Uppy est la
// porte d'entrée du dépôt, du sélecteur de fichiers et du presse-papiers (`useDropzone` de `PhotoDropzone`), et
// rien de plus : il vérifie le type et le poids de chaque fichier (ses « restrictions »), puis ses fichiers
// sont retirés dès qu'ils sont passés à `onAccept`. Il ne garde rien : la zone peut disparaître (changement
// d'étape) sans rien perdre.
//  - `known` : les clés (`toFileKey`) des fichiers déjà choisis, pour refuser un doublon et compter la place
//    restante (`CLIENT_DOCUMENT_MAX_FILES`) ;
//  - `rejections` : pourquoi des fichiers n'ont pas été pris (format, poids, doublon, trop de fichiers), jusqu'au
//    prochain lot (`beginBatch`).
export function useClientDocumentIntake({
  known,
  onAccept,
}: {
  known: readonly string[]
  onAccept: (files: File[]) => void
}) {
  const uid = useId()
  // Une seule instance pour toute la vie de la zone. Sans plugin d'interface, Uppy n'ouvre rien : il n'y a
  // rien à fermer.
  const [uppy] = useState(
    () =>
      new Uppy({
        id: `documents-${uid}`,
        autoProceed: false,
        restrictions: {
          allowedFileTypes: ACCEPT,
          maxFileSize: CLIENT_DOCUMENT_MAX_SIZE,
        },
      })
  )
  const [rejections, setRejections] = useState<PhotoRejection[]>([])

  // Ce que les écouteurs voient toujours à jour, sans se réabonner à chaque rendu.
  const emitAccepted = useEffectEvent(onAccept)
  const currentKnown = useEffectEvent(() => known)

  // Branché **avec** l'affichage de la zone (`useLayoutEffect`) : sous `useEffect`, un fichier arrivé entre les deux
  // entrait dans Uppy sans que personne ne l'écoute, et se perdait sans un mot.
  useLayoutEffect(() => {
    // Un fichier qu'Uppy refuse (mauvais type, trop lourd) : le refus est dit avec nos mots.
    function onRestrictionFailed(file: DroppedFile | undefined, error: Error) {
      setRejections((previous) => [
        ...previous,
        {
          fileName: file?.name ?? error.message,
          reason: file ? classifyRejection(file, RULES) : "other",
        },
      ])
    }

    // Un lot accepté par Uppy : la liste en prend ce qu'elle peut (de la place, pas de doublon).
    function onFilesAdded(files: DroppedFile[]) {
      uppy.removeFiles(files.map((file) => file.id))

      const candidates = files.flatMap((file) =>
        file.data instanceof File
          ? [{ id: toFileKey(file.data), file: file.data }]
          : []
      )
      const knownKeys = currentKnown()
      const { accepted, duplicates, overflow } = splitByCapacity(candidates, {
        knownIds: knownKeys,
        room: CLIENT_DOCUMENT_MAX_FILES - knownKeys.length,
      })
      if (accepted.length > 0) emitAccepted(accepted.map(({ file }) => file))

      const refused: PhotoRejection[] = [
        ...duplicates.map(({ file }) => ({
          fileName: file.name,
          reason: "duplicate" as const,
        })),
        ...overflow.map(({ file }) => ({
          fileName: file.name,
          reason: "count" as const,
        })),
      ]
      if (refused.length > 0) {
        setRejections((previous) => [...previous, ...refused])
      }
    }

    uppy.on("restriction-failed", onRestrictionFailed)
    uppy.on("files-added", onFilesAdded)
    return () => {
      uppy.off("restriction-failed", onRestrictionFailed)
      uppy.off("files-added", onFilesAdded)
    }
  }, [uppy])

  // Un nouveau lot efface les refus du précédent.
  function beginBatch() {
    setRejections([])
  }

  // Des fichiers qui ne passent pas par la zone de dépôt (le presse-papiers).
  function addFiles(files: File[], source: string) {
    beginBatch()
    uppy.addFiles(
      files.map((file) => ({
        name: file.name,
        type: file.type,
        data: file,
        source,
      }))
    )
  }

  return { uppy, rejections, beginBatch, addFiles }
}
