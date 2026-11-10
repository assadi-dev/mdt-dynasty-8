"use client"

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs"

import { CHARGES_VIEWS, type ChargesView } from "../types/charges"

// L'onglet (`?view=taxes`) et, à côté, l'état de la liste de l'onglet quitté : page, taille, recherche,
// tri et filtres (sens, type, secteur). Changer d'onglet repart d'une liste neuve (`convention-requetes.md`, « Fiche d'un
// élément »), donc les efface tous.
const PARAMS = {
  view: parseAsStringLiteral(CHARGES_VIEWS),
  page: parseAsString,
  pageSize: parseAsString,
  search: parseAsString,
  orderBy: parseAsString,
  orderDirection: parseAsString,
  operator: parseAsString,
  type: parseAsString,
  zoneIds: parseAsString,
}

const DEFAULT_VIEW: ChargesView = "margins"

// L'onglet affiché parmi ceux que les droits de lecture laissent voir (`available`, dans l'ordre des
// onglets) : celui de l'URL s'il est permis, sinon le premier permis ; `null` quand aucun ne l'est.
// Les marges sont l'onglet par défaut et ne s'écrivent pas dans l'URL.
export function useChargesView(available: readonly ChargesView[]) {
  const [params, setParams] = useQueryStates(PARAMS)
  const requested = params.view ?? DEFAULT_VIEW
  const view = available.includes(requested)
    ? requested
    : (available[0] ?? null)

  const setView = (next: ChargesView) => {
    if (next === view) return
    void setParams({
      view: next === DEFAULT_VIEW ? null : next,
      page: null,
      pageSize: null,
      search: null,
      orderBy: null,
      orderDirection: null,
      operator: null,
      type: null,
      zoneIds: null,
    })
  }

  return { view, setView }
}
