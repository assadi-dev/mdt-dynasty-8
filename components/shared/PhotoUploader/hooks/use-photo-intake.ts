"use client"

import Uppy, { type Meta, type UppyFile } from "@uppy/core"
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useState,
} from "react"

import { classifyRejection, splitByCapacity } from "../photo-rules"
import type { PhotoItem, PhotoRejection, PhotoRules } from "../types"

// Les fichiers d'Uppy, sans métadonnées ni réponse de serveur : il n'y a pas encore d'envoi.
type PhotoFile = UppyFile<Meta, Record<string, never>>

// L'entrée des fichiers, par Uppy : il vérifie le type et le poids de chaque fichier (ses
// « restrictions »), qu'il vienne d'un dépôt, du sélecteur de fichiers ou du presse-papiers.
//
// Uppy n'est ici que la porte d'entrée : la liste des photos appartient au parent. Dès qu'Uppy a accepté
// un lot, ses fichiers sont convertis en photos (`onAccept`) puis retirés d'Uppy. Il ne garde donc rien,
// et le composant peut disparaître (changement d'étape) sans rien perdre.
//
// Quand l'envoi vers le stockage existera, c'est ici qu'il se branchera : le plugin d'envoi d'Uppy, puis
// l'`id` d'une photo deviendra celui de son média.
export function usePhotoIntake({
  accept,
  maxFileSize,
  maxFiles,
  knownIds,
  onAccept,
}: PhotoRules & {
  // Les photos déjà dans la liste : un fichier déjà là n'y entre pas deux fois.
  knownIds: readonly string[]
  onAccept: (photos: PhotoItem[]) => void
}) {
  const uid = useId()
  // Une seule instance pour toute la vie du composant (la fonction d'initialisation évite d'en recréer
  // une à chaque rendu). Sans plugin d'interface, Uppy n'ouvre rien : il n'y a rien à fermer.
  const [uppy] = useState(
    () =>
      new Uppy({
        id: `photos-${uid}`,
        autoProceed: false,
        restrictions: { allowedFileTypes: [...accept], maxFileSize },
      })
  )
  const [rejections, setRejections] = useState<PhotoRejection[]>([])

  const acceptKey = accept.join(",")
  useEffect(() => {
    uppy.setOptions({
      restrictions: { allowedFileTypes: acceptKey.split(","), maxFileSize },
    })
  }, [uppy, acceptKey, maxFileSize])

  // Ce que les écouteurs voient toujours à jour, sans se réabonner à chaque rendu.
  const emitAccepted = useEffectEvent(onAccept)
  const currentRules = useEffectEvent(() => ({
    accept: acceptKey.split(","),
    maxFileSize,
    maxFiles,
    knownIds,
  }))

  // Branché **avec** l'affichage de la zone (`useLayoutEffect`) : sous `useEffect`, un fichier arrivé entre les deux
  // entrait dans Uppy sans que personne ne l'écoute, et se perdait sans un mot.
  useLayoutEffect(() => {
    // Un fichier qu'Uppy refuse (mauvais type, trop lourd) : le refus est dit avec nos mots.
    function onRestrictionFailed(file: PhotoFile | undefined, error: Error) {
      const current = currentRules()
      setRejections((previous) => [
        ...previous,
        {
          fileName: file?.name ?? error.message,
          reason: file ? classifyRejection(file, current) : "other",
        },
      ])
    }

    // Un lot accepté par Uppy : la liste en prend ce qu'elle peut (place, pas de doublon).
    function onFilesAdded(files: PhotoFile[]) {
      // Uppy n'est qu'une porte d'entrée : on l'a vidé avant de convertir.
      uppy.removeFiles(files.map((file) => file.id))

      const { knownIds: known, maxFiles: max } = currentRules()
      const { accepted, duplicates, overflow } = splitByCapacity(
        files.filter((file) => file.data instanceof Blob),
        { knownIds: known, room: max - known.length }
      )
      emitAccepted(
        accepted.map((file) => ({
          id: file.id,
          name: file.name,
          url: URL.createObjectURL(file.data as Blob),
        }))
      )
      const refused: PhotoRejection[] = [
        ...duplicates.map((file) => ({
          fileName: file.name ?? file.id,
          reason: "duplicate" as const,
        })),
        ...overflow.map((file) => ({
          fileName: file.name ?? file.id,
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
