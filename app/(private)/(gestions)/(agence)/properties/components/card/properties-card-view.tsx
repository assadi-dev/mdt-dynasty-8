"use client"

import { useMemo } from "react"

import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SearchField } from "@/components/shared/Inputs/search-field"
import { PROPERTY } from "@/constants/property"

import { usePropertiesCards } from "../../hooks/use-properties-cards"
import { usePropertyOptions } from "../../hooks/use-property-options"
import { usePropertyRowActions } from "../../hooks/use-property-row-actions"
import type { PropertyAbilities, PropertyView } from "../../types/property"
import { PropertiesEmpty } from "../properties-empty"
import { PropertiesFilters } from "../properties-filters"
import { PropertiesViewToggle } from "../properties-view-toggle"
import { PropertyAddLink } from "../property-add-link"
import { PropertyCard } from "./property-card"
import { PropertyCardGrid } from "./property-card-grid"

// Un id de la liste de choix vers son nom.
const toNames = (options: { value: string; label: string }[]) =>
  new Map(options.map(({ value, label }) => [value, label]))

// La vue cartes de la page Biens (maquette `dx49z`, `?vue=cartes`) : la même recherche et les mêmes filtres que le
// tableau (dans l'URL, ils survivent au changement de vue), les cartes en grille de quatre, et la page suivante qui
// se charge en arrivant en bas (défilement infini, sans pagination). La barre d'outils, de gauche à droite : la
// recherche, puis le sélecteur de vue, « Filtres » et « Ajouter » ; **pas de « Colonnes »** (il n'y a pas de
// colonnes), ni de sélection multiple, ni de tri (aucun n'est dessiné).
export function PropertiesCardView({
  abilities,
  view,
  onViewChange,
}: {
  abilities: PropertyAbilities
  view: PropertyView
  onViewChange: (view: PropertyView) => void
}) {
  const list = usePropertiesCards()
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
            onApply={list.setFilters}
          />
          {abilities.canCreate ? (
            <PropertyAddLink className="max-sm:col-span-2" />
          ) : null}
        </div>
      </RevealItem>

      <RevealItem>
        <PropertyCardGrid
          properties={list.properties}
          total={list.total}
          renderCard={(property) => (
            <PropertyCard
              key={property.id}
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
