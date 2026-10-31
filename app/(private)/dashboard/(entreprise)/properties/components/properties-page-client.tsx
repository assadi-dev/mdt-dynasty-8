"use client"

import { parseAsStringLiteral, useQueryState } from "nuqs"

import {
  PROPERTY_VIEWS,
  type PropertyAbilities,
  type PropertyScope,
} from "../types/property"
import { PropertiesCardView } from "./card/properties-card-view"
import { PropertiesTableView } from "./table/properties-table-view"

// La page Biens : la liste des biens en **tableau** (maquette `ohrcM`, la vue par défaut) ou en **cartes**
// (maquette `dx49z`, `?vue=cartes`). Le sélecteur de vue de la barre d'outils change la vue sans toucher à la
// recherche ni aux filtres, qui vivent dans l'URL sous leurs propres noms ; chaque vue lit ses données et dessine
// sa barre d'outils (la vue cartes n'a pas de « Colonnes »).
//
// `scope` `"available"` : la page « Biens disponibles » (`/available-properties`) rend ces mêmes vues pour gérer la
// disponibilité des biens : tous les biens, sans « En ligne », actions, sélection ni « Ajouter »).
export function PropertiesPageClient({
  abilities,
  scope = "all",
}: {
  abilities: PropertyAbilities
  scope?: PropertyScope
}) {
  const [view, setView] = useQueryState(
    "vue",
    parseAsStringLiteral(PROPERTY_VIEWS).withDefault("tableau")
  )
  const onViewChange = (next: (typeof PROPERTY_VIEWS)[number]) =>
    void setView(next)

  return view === "cartes" ? (
    <PropertiesCardView
      abilities={abilities}
      view={view}
      onViewChange={onViewChange}
      scope={scope}
    />
  ) : (
    <PropertiesTableView
      abilities={abilities}
      view={view}
      onViewChange={onViewChange}
      scope={scope}
    />
  )
}
