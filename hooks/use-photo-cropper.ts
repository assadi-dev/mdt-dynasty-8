"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type {
  CropperPreviewRef,
  CropperRef,
  CropperState,
} from "react-advanced-cropper"

import { PHOTO_CROPPER } from "@/constants/photo-cropper"
import {
  UPLOAD_MAX_SIZE,
  UPLOAD_MIME_TYPES,
} from "@/features/uploads/dto/schema"

// Le portrait par défaut (décorateurs) : 3 de large pour 4 de haut.
export const PHOTO_ASPECT_RATIO = 3 / 4

// Le cadre carré : la photo de profil d'un employé (« Mon profil »), 1:1. `usePhotoCropper({ aspectRatio })`.
export const SQUARE_ASPECT_RATIO = 1

// Les formats que la route d'envoi accepte (`UPLOAD_MIME_TYPES`) : un fichier refusé ici l'aurait été là.
export const PHOTO_ACCEPT: readonly string[] = Object.keys(UPLOAD_MIME_TYPES)

// La photo recadrée : un JPEG de 1200 × 1600 au plus (1200 × 1200 en carré), loin sous le plafond d'envoi. Un PNG transparent est
// posé sur fond blanc (le JPEG n'a pas de transparence).
const OUTPUT_TYPE = "image/jpeg"
const OUTPUT_QUALITY = 0.92
const OUTPUT_MAX_WIDTH = 1200
const OUTPUT_MAX_HEIGHT = 1600
const OUTPUT_BACKGROUND = "#ffffff"

// Un pas de zoom : la photo grossit de 25 %, ou revient en arrière du même pas.
const ZOOM_STEP = 1.25

// Le fichier choisi, et l'adresse `blob:` qui l'affiche dans le recadrage.
export type PhotoSource = { file: File; url: string }

// « portrait.png » → « portrait.jpg » : le fichier recadré est un JPEG.
export function toCroppedName(name: string) {
  const base = name.replace(/\.[^.]+$/, "").trim()
  return `${base || "photo"}.jpg`
}

export const toMegabytes = (bytes: number) =>
  `${Math.round(bytes / (1024 * 1024))} Mo`

// Le choix et le recadrage d'**une** photo, pour tout écran qui en a une (décorateur en 3:4, « Mon profil » en 1:1). Le hook porte la logique ; `PhotoCropperField` (`components/shared/PhotoCropper/`)
// l'affiche.
//  - `select(file)` contrôle le fichier (format, taille) et l'affiche dans le recadrage ; un refus laisse la
//    photo d'avant et pose `error` ;
//  - `rotate`, `zoomIn`, `zoomOut` et `reset` agissent sur le recadrage ;
//  - `crop()` rend la photo recadrée, prête à envoyer (`File`), ou `null` s'il n'y a rien à recadrer ou que le
//    recadrage a échoué (`error` le dit) ;
//  - `keep()` est `crop()` pour un écran qui quitte le recadrage avant l'envoi : le cadrage est retenu et revient
//    quand le recadrage se remonte (`restore`, appelé par `PhotoCropperEditor` quand l'image est prête) ;
//  - `clear()` retire la photo choisie, `clearError()` n'efface que le dernier refus.
// L'adresse `blob:` du fichier est libérée quand la photo change ou que l'écran se ferme.
export function usePhotoCropper({
  aspectRatio = PHOTO_ASPECT_RATIO,
  accept = PHOTO_ACCEPT,
  maxSize = UPLOAD_MAX_SIZE,
}: {
  aspectRatio?: number
  accept?: readonly string[]
  maxSize?: number
} = {}) {
  const cropperRef = useRef<CropperRef>(null)
  const previewRef = useRef<CropperPreviewRef>(null)
  const [source, setSource] = useState<PhotoSource | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Le cadrage retenu par `keep()`, pour cette photo.
  const framingRef = useRef<CropperState | null>(null)

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url)
    },
    [source]
  )

  const select = useCallback(
    (file: File | null | undefined) => {
      if (!file) return false
      if (!accept.includes(file.type)) {
        setError(PHOTO_CROPPER.error.type)
        return false
      }
      if (file.size > maxSize) {
        setError(`${PHOTO_CROPPER.error.size} ${toMegabytes(maxSize)}.`)
        return false
      }
      setError(null)
      framingRef.current = null
      setSource({ file, url: URL.createObjectURL(file) })
      return true
    },
    [accept, maxSize]
  )

  const clear = useCallback(() => {
    setSource(null)
    setError(null)
  }, [])

  // Un nouveau choix de fichier commence : le refus du précédent s'efface.
  const clearError = useCallback(() => setError(null), [])

  const crop = useCallback(async () => {
    if (!source) return null
    const canvas = cropperRef.current?.getCanvas({
      maxWidth: OUTPUT_MAX_WIDTH,
      maxHeight: OUTPUT_MAX_HEIGHT,
      fillColor: OUTPUT_BACKGROUND,
      imageSmoothingQuality: "high",
    })
    const blob = canvas
      ? await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, OUTPUT_TYPE, OUTPUT_QUALITY)
        )
      : null
    if (!blob) {
      setError(PHOTO_CROPPER.error.crop)
      return null
    }
    setError(null)
    return new File([blob], toCroppedName(source.file.name), {
      type: OUTPUT_TYPE,
    })
  }, [source])

  const keep = useCallback(async () => {
    // Lu avant `crop()` : la recadreuse peut disparaître pendant l'écriture du fichier.
    const framing = cropperRef.current?.getState?.() ?? null
    const file = await crop()
    if (file) framingRef.current = framing
    return file
  }, [crop])

  const restore = useCallback((cropper: CropperRef) => {
    if (framingRef.current) cropper.setState(framingRef.current)
  }, [])

  const rotate = useCallback(() => cropperRef.current?.rotateImage(90), [])
  const zoomIn = useCallback(() => cropperRef.current?.zoomImage(ZOOM_STEP), [])
  const zoomOut = useCallback(
    () => cropperRef.current?.zoomImage(1 / ZOOM_STEP),
    []
  )
  const reset = useCallback(() => cropperRef.current?.reset(), [])

  // À chaque mouvement du recadrage, l'aperçu se redessine.
  const updatePreview = useCallback(
    (cropper: CropperRef) => previewRef.current?.update(cropper),
    []
  )

  return {
    aspectRatio,
    accept,
    maxSize,
    source,
    error,
    cropperRef,
    previewRef,
    select,
    clear,
    clearError,
    crop,
    keep,
    restore,
    rotate,
    zoomIn,
    zoomOut,
    reset,
    updatePreview,
  }
}

export type PhotoCropperController = ReturnType<typeof usePhotoCropper>
