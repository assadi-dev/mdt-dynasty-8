"use client"

import { useCallback, useMemo, useState } from "react"

import type { ManagedGallery } from "@/features/gallery/dto/schema"

import { describeChanges, galleryDraftReducer } from "../services/gallery.utils"
import type { GalleryDraft, GalleryDraftAction } from "../types/gallery"

const EMPTY: GalleryDraft = []

// Le brouillon de la galerie : tant qu'on n'a rien touché, c'est la galerie enregistrée elle-même ; la première
// modification en fait une copie, qu'on change dans le navigateur jusqu'à « Publier la galerie » (ou « Annuler les
// modifications »). Une galerie rechargée pendant qu'on modifie (autre onglet, autre administrateur) ne remplace
// pas le brouillon : les modifications se comptent par rapport à la dernière galerie lue.
//
// - `changes` : ce que le brouillon change, une ligne par sujet ; vide quand il redevient identique à la galerie ;
// - `selectedId` : la catégorie affichée à droite (la première par défaut, ou si la sélectionnée est retirée).
export function useGalleryDraft(saved: ManagedGallery | undefined) {
  const [edited, setEdited] = useState<GalleryDraft | null>(null)
  const [selected, setSelected] = useState<string | null>(null)

  const draft = edited ?? saved ?? EMPTY

  const dispatch = useCallback(
    (action: GalleryDraftAction) =>
      setEdited((current) =>
        galleryDraftReducer(current ?? saved ?? EMPTY, action)
      ),
    [saved]
  )

  const changes = useMemo(
    () => (saved ? describeChanges(saved, draft) : []),
    [saved, draft]
  )

  const selectedIndex = draft.findIndex(({ id }) => id === selected)
  const index = selectedIndex < 0 ? 0 : selectedIndex

  // Une catégorie ajoutée devient la catégorie affichée : c'est elle qu'on remplit ensuite.
  const addCategory = useCallback(
    (id: string, name: string) => {
      dispatch({ type: "addCategory", id, name })
      setSelected(id)
    },
    [dispatch]
  )

  const discard = useCallback(() => setEdited(null), [])

  return {
    draft,
    changes,
    isDirty: changes.length > 0,
    selectedId: draft[index]?.id ?? null,
    selectedCategory: draft[index] ?? null,
    selectedRank: index + 1,
    select: setSelected,
    dispatch,
    addCategory,
    discard,
  }
}
