"use client"

import { useMemo } from "react"

import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { PropertiesEmpty } from "@/components/shared/Properties/properties-empty"
import { PropertyCardGrid } from "@/components/shared/Properties/property-card-grid"
import { PROPERTY } from "@/constants/property"

import { usePropertiesCards } from "../../hooks/use-properties-cards"
import { usePropertyOptions } from "../../hooks/use-property-options"
import { usePropertyRowActions } from "../../hooks/use-property-row-actions"
import type {
  PropertyAbilities,
  PropertyScope,
  PropertyView,
} from "../../types/property"
import { PropertiesFilters } from "../properties-filters"
import { PropertiesViewToggle } from "../properties-view-toggle"
import { PropertyAddLink } from "../property-add-link"
import { PropertyListCard } from "./property-list-card"

// La liste que la page « Biens disponibles » n'a pas dans son panneau de filtres : « En ligne ».
const AVAILABLE_HIDDEN_FILTERS = ["isOnline"] as const

// Un id de la liste de choix vers son nom.
const toNames = (options: { value: string; label: string }[]) =>
  new Map(options.map(({ value, label }) => [value, label]))

// La vue cartes de la page Biens (maquette `dx49z`, `?vue=cartes`) : la même recherche et les mêmes filtres que le
// tableau (dans l'URL, ils survivent au changement de vue), les cartes en grille de quatre, et la page suivante qui
// se charge en arrivant en bas (défilement infini, sans pagination). La barre d'outils, de gauche à droite : la
// recherche, puis le sélecteur de vue, « Filtres » et « Ajouter » ; **pas de « Colonnes »** (il n'y a pas de
// colonnes), ni de sélection multiple, ni de tri (aucun n'est dessiné).
//
// `scope` `"available"` : la même vue pour la page « Biens disponibles » : tous les biens, disponibles ou non, un panneau
// de filtres sans « En ligne », pas de « Ajouter », et des cartes sans pastille, sans « ⋮ » et sans « En ligne »
// (`PropertyListCard`).
export function PropertiesCardView({
  abilities,
  view,
  onViewChange,
  scope = "all",
}: {
  abilities: PropertyAbilities
  view: PropertyView
  onViewChange: (view: PropertyView) => void
  scope?: PropertyScope
}) {
  const available = scope === "available"
  const list = usePropertiesCards(scope)
  const options = usePropertyOptions()
  const rowActions = usePropertyRowActions()

  const { typeOptions, categoryOptions } = options
  const typeNames = useMemo(() => toNames(typeOptions), [typeOptions])
  const categoryNames = useMemo(
    () => toNames(categoryOptions),
    [categoryOptions]
  )

  return (
    <Reveal className="flex flex-col gap-5">
      <RevealItem className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          value={list.search}
          onChange={list.setSearch}
          label={PROPERTY.search.label}
          placeholder={PROPERTY.search.placeholder}
          className="sm:w-[400px]"
        />
        {/* Vue mobile : une grille à 2 colonnes (le sélecteur de vue et « Filtres », puis « Ajouter » sur toute
            la largeur). Dès `sm` : une rangée. */}
        <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
          <PropertiesViewToggle value={view} onValueChange={onViewChange} />
          <PropertiesFilters
            value={list.filters}
            typeOptions={typeOptions}
            categoryOptions={categoryOptions}
            optionsPending={options.isPending}
            hide={available ? AVAILABLE_HIDDEN_FILTERS : undefined}
            onApply={list.setFilters}
          />
          {abilities.canCreate && !available ? (
            <PropertyAddLink className="max-sm:col-span-2" />
          ) : null}
        </div>
      </RevealItem>

      <RevealItem>
        <PropertyCardGrid
          properties={list.properties}
          total={list.total}
          label={available ? PROPERTY.available.cardListLabel : undefined}
          renderCard={(property) => (
            <PropertyListCard
              key={property.id}
              scope={scope}
              property={property}
              typeName={typeNames.get(property.typeId)}
              categoryName={
                property.categoryId
                  ? categoryNames.get(property.categoryId)
                  : undefined
              }
              abilities={abilities}
              actions={rowActions}
            />
          )}
          isPending={list.isPending}
          isRefetching={list.isRefetching}
          isError={list.isError}
          onRetry={() => void list.refetch()}
          empty={
            <PropertiesEmpty
              isFiltered={list.isFiltered}
              onReset={list.resetFilters}
              {...(available && {
                title: PROPERTY.available.emptyTitle,
                description: PROPERTY.available.emptyDescription,
              })}
            />
          }
          hasNextPage={list.hasNextPage}
          isFetchingNextPage={list.isFetchingNextPage}
          onLoadMore={list.fetchNextPage}
        />
      </RevealItem>
    </Reveal>
  )
}
