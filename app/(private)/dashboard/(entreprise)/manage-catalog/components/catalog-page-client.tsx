"use client"

import { cn } from "cn"
import { LayoutGridIcon } from "lucide-react"

import {
  ListEmpty,
  ListError,
} from "@/components/shared/ListStates/list-states"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { Skeleton } from "@/components/ui/skeleton"
import { GALLERY } from "@/constants/gallery"

import { useFetchGalleryOptions } from "../hooks/use-fetch-gallery-options"
import { useFetchManagedGallery } from "../hooks/use-fetch-managed-gallery"
import { useGalleryDraft } from "../hooks/use-gallery-draft"
import { useGalleryModals } from "../hooks/use-gallery-modals"
import { useGalleryMutation } from "../hooks/use-gallery-mutation"
import { toPublishDto } from "../services/gallery.utils"
import type { GalleryAbilities } from "../types/gallery"
import { GalleryCategoriesPanel } from "./gallery-categories-panel"
import { GalleryCategoryEditor } from "./gallery-category-editor"
import { GalleryPublishBar } from "./gallery-publish-bar"

// La page Catalogue du back-office, partie Galerie (maquette `Y69r3`, `R28ZY` ;
// `maquette/decisions/bo-galerie.md`) : on choisit les catégories de la section Galerie de l'accueil, leur ordre et,
// pour chacune, ses biens (10 au plus). Tout se fait sur un **brouillon** (`useGalleryDraft`) : rien n'est visible sur
// le site avant « Publier la galerie » (`PATCH /api/v1/gallery`, la galerie entière en une transaction).
//
// À gauche l'étape 1 (les catégories : monter, descendre, glisser, masquer, ajouter), à droite l'étape 2 (la catégorie
// choisie et ses biens), en bas la barre de publication. Sans `manage-catalog:update`, la page se lit sans rien pouvoir
// changer.
//
// **La page tient dans la hauteur de l'écran** (dès `lg`, où les deux panneaux sont côte à côte) : les panneaux
// s'étirent sur toute la hauteur et la barre de publication est au bas de l'écran. Ce qui dépasse **défile à l'intérieur de
// la carte qui le contient** (les cases de biens, la liste des catégories), jamais la page ; les en-têtes des cartes restent
// en place. Sous `lg` les panneaux s'empilent et la page défile, la barre collée en bas.
// Les deux panneaux : empilés sous `lg`, côte à côte dès `lg`, où la rangée prend toute la hauteur que la page laisse
// (jamais moins que le plus haut des deux : `min-content`).
// La rangée prend la hauteur que la page laisse, **sans jamais dépasser** (`minmax(0, 1fr)`, `min-h-0`) : c'est ce qui
// fait défiler le contenu dans les cartes.
const PANELS =
  "grid gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[320px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]"

// La hauteur de la page dès `lg` : l'écran moins ce que le shell met autour (la topbar de 6 rem, 0,25 rem au-dessus du
// contenu et 1,75 rem dessous, soit 8 rem — `DashboardTopbar`, `DashboardShell`), avec un plancher : sur un écran très
// bas, c'est la page qui défile plutôt que des cartes écrasées.
const PAGE = "flex flex-col gap-6 lg:h-[calc(100svh-8rem)] lg:min-h-[30rem]"
const PAGE_FILL = "lg:h-[calc(100svh-8rem)] lg:min-h-[30rem]"

export function CatalogPageClient({
  abilities,
}: {
  abilities: GalleryAbilities
}) {
  const gallery = useFetchManagedGallery()
  // Les choix des fenêtres se chargent dès l'arrivée : leur ouverture n'attend rien.
  useFetchGalleryOptions({ enabled: abilities.canUpdate })
  const { publish } = useGalleryMutation()
  const state = useGalleryDraft(gallery.data)
  const { draft, dispatch, selectedCategory } = state

  const modals = useGalleryModals({
    draft,
    onAddCategory: ({ id, name }) => state.addCategory(id, name),
    onAddProperties: (categoryId, properties) =>
      dispatch({ type: "addProperties", categoryId, properties }),
    onRemoveCategory: (categoryId) =>
      dispatch({ type: "removeCategory", id: categoryId }),
  })

  if (gallery.isPending) return <GalleryPageSkeleton />
  if (gallery.isError) {
    return <ListError onRetry={() => void gallery.refetch()} />
  }

  return (
    <Reveal className={PAGE}>
      <RevealItem className={PANELS}>
        <GalleryCategoriesPanel
          categories={draft}
          selectedId={state.selectedId}
          canEdit={abilities.canUpdate}
          onSelect={state.select}
          onMove={(id, offset) =>
            dispatch({ type: "moveCategory", id, offset })
          }
          onReorder={(ids) => dispatch({ type: "reorderCategories", ids })}
          onToggleVisibility={(id) =>
            dispatch({ type: "toggleVisibility", id })
          }
          onAdd={modals.addCategory}
        />

        {selectedCategory ? (
          <GalleryCategoryEditor
            key={selectedCategory.id}
            category={selectedCategory}
            rank={state.selectedRank}
            canEdit={abilities.canUpdate}
            onAddProperties={() => modals.addProperties(selectedCategory)}
            onRemoveProperty={(propertyId) =>
              dispatch({
                type: "removeProperty",
                categoryId: selectedCategory.id,
                propertyId,
              })
            }
            onMoveProperty={(propertyId, offset) =>
              dispatch({
                type: "moveProperty",
                categoryId: selectedCategory.id,
                propertyId,
                offset,
              })
            }
            onReorderProperties={(ids) =>
              dispatch({
                type: "reorderProperties",
                categoryId: selectedCategory.id,
                ids,
              })
            }
            onRemoveCategory={() => modals.removeCategory(selectedCategory)}
          />
        ) : (
          <ListEmpty
            icon={LayoutGridIcon}
            title={GALLERY.editor.empty.title}
            description={GALLERY.editor.empty.description}
            className="flex flex-col justify-center"
          />
        )}
      </RevealItem>

      {abilities.canUpdate ? (
        <RevealItem>
          <GalleryPublishBar
            changes={state.changes}
            isPending={publish.isPending}
            onDiscard={state.discard}
            onPublish={() =>
              publish.mutate(toPublishDto(draft), { onSuccess: state.discard })
            }
          />
        </RevealItem>
      ) : null}
    </Reveal>
  )
}

// Le chargement de la galerie : deux panneaux de la taille des vrais (le premier chargement seulement).
function GalleryPageSkeleton() {
  return (
    <div aria-busy="true" className={cn(PANELS, PAGE_FILL)}>
      <Skeleton className="min-h-[420px] rounded-xl" />
      <Skeleton className="min-h-[480px] rounded-xl" />
    </div>
  )
}
