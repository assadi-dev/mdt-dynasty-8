"use client"

import { cn } from "cn"
import { CheckIcon, HomeIcon, LayoutGridIcon, PlusIcon } from "lucide-react"
import { useMemo, useState } from "react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import {
  ListEmpty,
  ListError,
} from "@/components/shared/ListStates/list-states"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { SegmentBar } from "@/components/shared/SegmentBar/segment-bar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { GALLERY } from "@/constants/gallery"
import { MODAL } from "@/constants/modal"
import {
  GALLERY_PROPERTIES_MAX,
  type GalleryOptionProperty,
} from "@/features/gallery/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { normalizeText } from "@/lib/normalize-text"

import { useFetchGalleryOptions } from "../../hooks/use-fetch-gallery-options"
import { otherRanks, toDraftProperty } from "../../services/gallery.utils"
import type { GalleryDraft, GalleryDraftProperty } from "../../types/gallery"

const text = GALLERY.addProperties
// Une liste de choix de Base UI n'a pas de valeur vide : « toutes les catégories » porte celle-ci.
const ALL = "all"

// Le filtre par catégorie de bien (« Toutes catégories ») est **masqué** (décidé le 05/11/2026) : la fenêtre ne propose
// que les biens en ligne de la catégorie à laquelle on ajoute, et l'état vide quand elle n'en a aucun. Le code du filtre
// reste en place (choix de catégorie, ouverture sur la catégorie, repli sur tous les biens et message) : passer ceci à
// `true` le rallume, ou la prop `categoryFilter` de la fenêtre pour un seul appel (les tests). Cf. `decisions/galerie.md`.
const CATEGORY_FILTER = false

const TAG =
  "absolute top-[7px] flex h-[22px] items-center gap-1 rounded-full px-2 text-[10.5px] font-semibold"
const CHECK =
  "absolute top-[7px] right-[7px] grid size-[22px] place-items-center rounded-full"

// Une carte de la grille : un bien en ligne, avec ce que la galerie en sait. Quatre états (maquette `R28ZY`) :
// déjà dans cette catégorie (assombrie, sa position et « ✓ Ajouté »), choisi (or clair, « Position 7 » et une coche),
// aussi dans une autre catégorie (« Aussi en 02 », qui n'empêche rien : un bien peut figurer dans plusieurs
// catégories), libre.
function PropertyChoice({
  property,
  placedRank,
  selectedPosition,
  elsewhere,
  disabled,
  onToggle,
}: {
  property: GalleryOptionProperty
  // Sa position dans la catégorie, s'il y est déjà.
  placedRank: number | null
  // La position qu'il prendrait, s'il est choisi.
  selectedPosition: number | null
  elsewhere: number[]
  disabled: boolean
  onToggle: () => void
}) {
  const isPlaced = placedRank !== null
  const isSelected = selectedPosition !== null

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isPlaced || isSelected}
      aria-label={text.cardLabel(property.name)}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "flex h-[132px] flex-col overflow-hidden rounded-[10px] border bg-background text-left transition-colors outline-none focus-visible:shadow-lux-focus disabled:cursor-default",
        isSelected ? "border-primary-soft" : "border-foreground/12",
        disabled && !isPlaced && "opacity-50"
      )}
    >
      <span className="dark relative block h-[92px] shrink-0">
        <PropertyCover
          url={property.coverUrl}
          offline={isPlaced}
          className="h-full w-full rounded-none border-0"
        />
        {isPlaced ? (
          <>
            <span
              className={cn(
                TAG,
                "left-[7px] w-[22px] justify-center bg-foreground/15 px-0 text-foreground"
              )}
            >
              {placedRank}
            </span>
            <span
              className={cn(TAG, "right-[7px] bg-background/80 text-foreground")}
            >
              <CheckIcon aria-hidden="true" className="size-3" />
              {text.added}
            </span>
          </>
        ) : isSelected ? (
          <>
            <span
              className={cn(TAG, "left-[7px] bg-primary-soft text-primary-foreground")}
            >
              {GALLERY.editor.position(selectedPosition)}
            </span>
            <span className={cn(CHECK, "bg-primary-soft text-primary-foreground")}>
              <CheckIcon aria-hidden="true" className="size-3" />
            </span>
          </>
        ) : (
          <>
            {elsewhere.length > 0 ? (
              <span
                className={cn(
                  TAG,
                  "left-[7px] border border-foreground/12 bg-background/70 text-foreground"
                )}
              >
                {text.elsewhere(elsewhere)}
              </span>
            ) : null}
            <span
              aria-hidden="true"
              className={cn(CHECK, "border border-foreground/70 bg-background/60")}
            />
          </>
        )}
      </span>
      <span
        className={cn(
          "flex flex-1 items-center px-2.5",
          isSelected && "bg-primary-soft/12"
        )}
      >
        <span
          className={cn(
            "truncate font-lux text-sm leading-none font-medium",
            isSelected
              ? "text-gold-soft"
              : isPlaced
                ? "text-muted-foreground"
                : "text-foreground"
          )}
        >
          {property.name}
        </span>
      </span>
    </button>
  )
}

// La fenêtre « Ajouter des biens à « Villas & Domaines » » (maquette `R28ZY`) : les biens en ligne de la catégorie (ceux
// dont la catégorie de bien est celle-ci), avec une recherche par nom et « Masquer les biens placés ailleurs » ; sans bien,
// l'état vide. Le filtre par catégorie de bien (« Toutes catégories ») est masqué : `CATEGORY_FILTER`. On en coche un ou
// plusieurs ; ils s'ajoutent **à la suite**, dans l'ordre où on les a choisis, sans dépasser les 10 de la catégorie. Le pied dit où
// ils vont et combien de places restent.
//
// La fenêtre garde `draft` tel qu'il était à l'ouverture (rien d'autre ne le change pendant qu'elle est ouverte) et
// rend les biens choisis par `onAdd` ; c'est la page qui les pose dans le brouillon. Elle lit elle-même les choix de la
// page (cache partagé, déjà chargés par la page).
export function AddPropertiesModal({
  categoryId,
  draft,
  onAdd,
  categoryFilter = CATEGORY_FILTER,
}: {
  categoryId: string
  draft: GalleryDraft
  onAdd: (properties: GalleryDraftProperty[]) => void
  // Montre le filtre par catégorie de bien ; par défaut, le réglage `CATEGORY_FILTER` du module.
  categoryFilter?: boolean
}) {
  const { close } = useModalController()
  const { data, isPending, isError, refetch } = useFetchGalleryOptions()
  // `null` tant que le filtre n'a pas été touché : il suit alors la catégorie à laquelle on ajoute (voir plus bas).
  const [pickedFilter, setPickedFilter] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [hidePlaced, setHidePlaced] = useState(false)
  // Les ids choisis, dans l'ordre du choix : c'est l'ordre dans lequel ils s'ajoutent.
  const [chosen, setChosen] = useState<string[]>([])

  const category = draft.find(({ id }) => id === categoryId)
  const placed = useMemo(
    () => new Map((category?.properties ?? []).map(({ id }, i) => [id, i + 1])),
    [category]
  )
  const placedCount = placed.size
  const room = GALLERY_PROPERTIES_MAX - placedCount
  const atCapacity = chosen.length >= room

  // La fenêtre s'ouvre sur les biens en ligne de la catégorie elle-même (la catégorie de bien du même nom : `Suite` →
  // les biens classés `Suite`) ; l'utilisateur change de catégorie, ou passe à « Toutes catégories », par le filtre.
  // Une catégorie sans bien en ligne ne montrerait qu'une liste vide : la fenêtre reste alors sur tous les biens, et le
  // dit (`ownCount === 0`), tant que le filtre n'a pas été touché.
  const ownCount = useMemo(
    () =>
      (data?.properties ?? []).filter(
        (property) => property.categoryId === categoryId
      ).length,
    [data, categoryId]
  )
  // Filtre masqué : la fenêtre reste sur la catégorie à laquelle on ajoute, sans choix possible.
  const filterCategory = categoryFilter
    ? (pickedFilter ?? (ownCount > 0 ? categoryId : ALL))
    : categoryId
  const showsAllByDefault =
    categoryFilter &&
    pickedFilter === null &&
    data !== undefined &&
    ownCount === 0

  const properties = useMemo(() => {
    const term = normalizeText(search)
    return (data?.properties ?? []).filter(
      (property) =>
        (filterCategory === ALL || property.categoryId === filterCategory) &&
        (term === "" || normalizeText(property.name).includes(term)) &&
        (!hidePlaced || otherRanks(draft, categoryId, property.id).length === 0)
    )
  }, [data, filterCategory, search, hidePlaced, draft, categoryId])

  // Filtre masqué, la catégorie n'est pas un filtre qu'on a posé : c'est le contenu de la fenêtre (son nombre de biens).
  const isFiltered =
    (categoryFilter && filterCategory !== ALL) ||
    search.trim() !== "" ||
    hidePlaced
  const total = data?.properties.length ?? 0
  const counter = isFiltered
    ? text.matching(properties.length)
    : categoryFilter
      ? text.total(total)
      : text.inCategory(ownCount, category?.name ?? "")

  const toggle = (id: string) =>
    setChosen((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : current.length < room
          ? [...current, id]
          : current
    )

  function submit() {
    const byId = new Map((data?.properties ?? []).map((p) => [p.id, p]))
    onAdd(
      chosen.flatMap((id) => {
        const property = byId.get(id)
        return property ? [toDraftProperty(property)] : []
      })
    )
    close()
  }

  const categoryItems = [
    { value: ALL, label: text.allCategories },
    ...(data?.categories ?? []).map(({ id, name }) => ({
      value: id,
      label: name,
    })),
  ]

  return (
    <FormModalContent
      title={text.title(category?.name ?? "")}
      description={text.description}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {categoryFilter ? (
            <MenuSelect
              label={text.categoryFilter}
              icon={LayoutGridIcon}
              items={categoryItems}
              value={filterCategory}
              onValueChange={setPickedFilter}
              className="w-full sm:w-[190px]"
            />
          ) : null}
          <SearchField
            value={search}
            onChange={setSearch}
            label={text.searchLabel}
            placeholder={text.search}
            className="sm:flex-1"
          />
          <label className="flex shrink-0 cursor-pointer items-center gap-2 px-1 text-[11.5px] text-muted-foreground">
            <Switch
              size="default"
              checked={hidePlaced}
              onCheckedChange={setHidePlaced}
              aria-label={text.hidePlaced}
            />
            {text.hidePlaced}
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-medium">{counter}</p>
            {showsAllByDefault ? (
              <p>{text.noneInCategory(category?.name ?? "")}</p>
            ) : null}
          </div>
          <ul className="flex flex-wrap items-center gap-3.5">
            {[
              ["bg-primary-soft", text.legend.selected],
              ["bg-primary", text.legend.added],
              ["bg-lux-stone", text.legend.elsewhere],
            ].map(([dot, label]) => (
              <li key={label} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn("size-[7px] rounded-full", dot)}
                />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="max-h-[min(52vh,420px)] overflow-y-auto pr-1">
          {isPending ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 10 }, (_, index) => (
                <Skeleton key={index} className="h-[132px] rounded-[10px]" />
              ))}
            </div>
          ) : isError ? (
            <ListError onRetry={() => void refetch()} />
          ) : !categoryFilter && ownCount === 0 ? (
            // La catégorie n'a aucun bien en ligne : rien à chercher ni à filtrer.
            <ListEmpty
              icon={HomeIcon}
              title={text.emptyCategory.title(category?.name ?? "")}
              description={text.emptyCategory.description}
            />
          ) : properties.length === 0 ? (
            <ListEmpty
              icon={HomeIcon}
              title={text.empty.title}
              description={text.empty.description}
            />
          ) : (
            <div
              role="group"
              aria-label={text.title(category?.name ?? "")}
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
            >
              {properties.map((property) => {
                const chosenIndex = chosen.indexOf(property.id)
                const placedRank = placed.get(property.id) ?? null
                return (
                  <PropertyChoice
                    key={property.id}
                    property={property}
                    placedRank={placedRank}
                    selectedPosition={
                      chosenIndex < 0 ? null : placedCount + chosenIndex + 1
                    }
                    elsewhere={otherRanks(draft, categoryId, property.id)}
                    disabled={
                      placedRank !== null || (chosenIndex < 0 && atCapacity)
                    }
                    onToggle={() => toggle(property.id)}
                  />
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-foreground/12 pt-4">
        <div className="flex items-center gap-3">
          <SegmentBar
            total={GALLERY_PROPERTIES_MAX}
            filled={placedCount}
            pending={chosen.length}
            label={GALLERY.editor.progress(placedCount + chosen.length)}
            className="hidden w-[127px] sm:flex"
          />
          <div aria-live="polite" className="flex flex-col gap-0.5">
            <span className="text-[12.5px] font-bold text-foreground">
              {text.selectedCount(chosen.length)}
            </span>
            <span className="text-[11.5px] text-muted-foreground">
              {room === 0
                ? text.full
                : chosen.length > 0
                  ? text.summary(placedCount + 1, room - chosen.length)
                  : text.summaryEmpty(room)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Button type="button" variant="outline" onClick={close}>
            {MODAL.button.cancel}
          </Button>
          <Button
            type="button"
            disabled={chosen.length === 0}
            onClick={submit}
            className="gap-2"
          >
            <PlusIcon aria-hidden="true" />
            {chosen.length > 0 ? text.submit(chosen.length) : text.submitEmpty}
          </Button>
        </div>
      </div>
    </FormModalContent>
  )
}
