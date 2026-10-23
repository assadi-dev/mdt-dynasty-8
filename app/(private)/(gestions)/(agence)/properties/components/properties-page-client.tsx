"use client"

import { PlusIcon } from "lucide-react"
import Link from "next/link"
import { useMemo } from "react"

import { DataTable } from "@/components/shared/DataTable/data-table"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SelectionActionBar } from "@/components/shared/selection-action-bar/selection-action-bar"
import { buttonVariants } from "@/components/ui/button"
import { PROPERTY } from "@/constants/property"
import { APP_PAGES } from "@/core/page-and-routes"

import { usePropertiesSelectionActions } from "../hooks/use-properties-selection-actions"
import { usePropertiesTable } from "../hooks/use-properties-table"
import { usePropertyOptions } from "../hooks/use-property-options"
import { usePropertyRowActions } from "../hooks/use-property-row-actions"
import type { PropertyAbilities } from "../types/property"
import { RemovePropertiesAction } from "./selection-actions/remove-properties-action"
import { PropertiesEmpty } from "./table/properties-empty"
import { PropertiesFilters } from "./table/properties-filters"
import { PropertiesViewToggle } from "./table/properties-view-toggle"
import { createPropertyColumns } from "./table/property-columns"

// Le nom d'un bien pour sa case (« Sélectionner la ligne Villa Aurore »). Fonction de module : une
// référence stable.
const getRowLabel = (property: { name: string }) => property.name

// Un id de la liste de choix vers son nom.
const toNames = (options: { value: string; label: string }[]) =>
  new Map(options.map(({ value, label }) => [value, label]))

// La page Biens (maquette `ohrcM`, vue tableau par défaut) : le tableau partagé, branché sur
// `GET /api/v1/properties`. Recherche, filtres, tri, page et colonnes affichées passent par
// `usePropertiesTable`. La barre d'outils, de gauche à droite : la recherche, puis le sélecteur de vue,
// « Filtres » (panneau à cinq listes), « Colonnes » et « Ajouter » (le seul bouton or plein, qui mène à
// l'éditeur).
//
// « Ajouter » est un lien (il change de page), pas un bouton : `buttonVariants` donne à un `Link` l'aspect
// d'un `Button`. On n'écrit pas `<Button render={<Link />}>` : Base UI pose `role="button"` sur le bouton,
// ce qui masquerait le rôle « lien » de l'ancre
// (cf. https://ui.shadcn.com/docs/components/base/button#as-link).
export function PropertiesPageClient({
  abilities,
}: {
  abilities: PropertyAbilities
}) {
  const list = usePropertiesTable()
  const options = usePropertyOptions()
  const rowActions = usePropertyRowActions()
  const actions = usePropertiesSelectionActions({
    onDeleted: list.clearSelection,
  })

  // Les listes de choix donnent aux colonnes le nom du type et de la catégorie de chaque bien.
  const { typeOptions, categoryOptions } = options
  const columns = useMemo(
    () =>
      createPropertyColumns({
        typeNames: toNames(typeOptions),
        categoryNames: toNames(categoryOptions),
        abilities,
        actions: rowActions,
      }),
    [typeOptions, categoryOptions, abilities, rowActions]
  )

  return (
    <>
      <Reveal className="flex flex-col gap-5">
        <RevealItem>
          <DataTable
            label={PROPERTY.table.label}
            columns={columns}
            data={list.properties}
            controls={list.controls}
            total={list.total}
            pageCount={list.pageCount}
            isLoading={list.isPending}
            isRefetching={list.isRefetching}
            isError={list.isError}
            onRetry={() => list.refetch()}
            empty={
              <PropertiesEmpty
                isFiltered={list.isFiltered}
                onReset={list.resetFilters}
              />
            }
            search={{
              ...PROPERTY.search,
              className: "sm:w-[400px]",
            }}
            selectable={abilities.canDelete}
            getRowLabel={getRowLabel}
            rowClassName="h-[68px]"
            filters={
              <>
                <PropertiesViewToggle />
                <PropertiesFilters
                  value={list.filters}
                  typeOptions={typeOptions}
                  categoryOptions={categoryOptions}
                  optionsPending={options.isPending}
                  onApply={list.setFilters}
                />
              </>
            }
            toolbar={
              abilities.canCreate ? (
                <Link
                  href={APP_PAGES.propertiesEditor.path}
                  aria-label={PROPERTY.button.createLabel}
                  className={buttonVariants({
                    className:
                      "h-[38px] gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold max-sm:w-full",
                  })}
                >
                  <PlusIcon aria-hidden="true" className="size-4" />
                  {PROPERTY.button.create}
                </Link>
              ) : null
            }
          />
        </RevealItem>
      </Reveal>

      {abilities.canDelete ? (
        <SelectionActionBar
          selectedCount={list.selected.length}
          onClear={list.clearSelection}
        >
          <RemovePropertiesAction
            properties={list.selected}
            onRequest={actions.remove}
          />
        </SelectionActionBar>
      ) : null}
    </>
  )
}
