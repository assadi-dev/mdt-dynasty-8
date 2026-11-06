"use client"

import { useCallback, useMemo, useState } from "react"

import type { ManagedFeaturedProperties } from "@/features/featured-properties/dto/schema"

import {
  featuredDraftReducer,
  hasChanges,
} from "../services/featured-properties.utils"
import type {
  FeaturedDraft,
  FeaturedDraftAction,
} from "../types/featured-properties"

const EMPTY: FeaturedDraft = []

// Le brouillon des biens d'exception : tant qu'on n'a rien touché, c'est la liste enregistrée elle-même ; la première
// modification en fait une copie, qu'on change dans le navigateur jusqu'à « Publier ». Une liste rechargée pendant qu'on
// modifie (autre onglet, autre administrateur) ne remplace pas le brouillon. Il n'y a pas de bouton pour l'abandonner :
// recharger la page le fait.
export function useFeaturedPropertiesDraft(
  saved: ManagedFeaturedProperties | undefined
) {
  const [edited, setEdited] = useState<FeaturedDraft | null>(null)

  const draft = edited ?? saved ?? EMPTY

  const dispatch = useCallback(
    (action: FeaturedDraftAction) =>
      setEdited((current) =>
        featuredDraftReducer(current ?? saved ?? EMPTY, action)
      ),
    [saved]
  )

  const isDirty = useMemo(
    () => (saved ? hasChanges(saved, draft) : false),
    [saved, draft]
  )

  // Après une publication, la liste enregistrée est celle que l'API a rendue : le brouillon s'efface.
  const reset = useCallback(() => setEdited(null), [])

  return { draft, isDirty, dispatch, reset }
}
