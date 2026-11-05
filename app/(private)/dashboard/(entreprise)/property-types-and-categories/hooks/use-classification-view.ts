"use client"

import {
  parseAsBoolean,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs"

import {
  CLASSIFICATION_VIEWS,
  type ClassificationView,
} from "../types/classification"

// L'onglet (`?view=categories`) et, à côté, l'état de la liste de l'onglet quitté : page, taille,
// recherche, tri et filtre. Changer d'onglet repart d'une liste neuve (`convention-requetes.md`, « Fiche
// d'un élément »), donc les efface tous.
const PARAMS = {
  view: parseAsStringLiteral(CLASSIFICATION_VIEWS),
  page: parseAsString,
  pageSize: parseAsString,
  search: parseAsString,
  orderBy: parseAsString,
  orderDirection: parseAsString,
  isVisible: parseAsBoolean,
}

const DEFAULT_VIEW: ClassificationView = "types"

// L'onglet affiché parmi ceux que les droits de lecture laissent voir (`available`, dans l'ordre des
// onglets) : celui de l'URL s'il est permis, sinon le premier permis ; `null` quand aucun ne l'est. Les
// types sont l'onglet par défaut et ne s'écrivent pas dans l'URL.
export function useClassificationView(
  available: readonly ClassificationView[]
) {
  const [params, setParams] = useQueryStates(PARAMS)
  const requested = params.view ?? DEFAULT_VIEW
  const view = available.includes(requested)
    ? requested
    : (available[0] ?? null)

  const setView = (next: ClassificationView) => {
    if (next === view) return
    void setParams({
      view: next === DEFAULT_VIEW ? null : next,
      page: null,
      pageSize: null,
      search: null,
      orderBy: null,
      orderDirection: null,
      isVisible: null,
    })
  }

  return { view, setView }
}
