import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { DECORATOR } from "@/constants/decorator"
import type { Decorator } from "@/features/decorators/dto/schema"
import { toFullName } from "@/lib/full-name"

import type { DecoratorRowActions } from "../../hooks/use-decorator-row-actions"
import { formatDecoratorDate } from "../../services/decorators.utils"
import type { DecoratorAbilities } from "../../types/decorator"
import { AddDecoratorWorksAction } from "./add-decorator-works-action"
import { DecoratorIdentityCell } from "./decorator-cells"
import { DecoratorWorksButton } from "./decorator-works-button"
import { ChangeDecoratorPhotoAction } from "./change-decorator-photo-action"
import { DeleteDecoratorAction } from "./delete-decorator-action"
import { EditDecoratorAction } from "./edit-decorator-action"

const helper = createDataTableColumnHelper<Decorator>()

const SOFT = "text-fg-2"
// Un texte libre (expérience, type de décoration) : coupé à la largeur de la colonne, entier au survol.
const FREE_TEXT = `${SOFT} max-w-[220px] truncate`

const orNoValue = (value: string) => value || DECORATOR.noValue

// Les colonnes de la maquette (`maquette/decisions/bo-decorateurs.md`) : Décorateur, Réalisations (le bouton
// qui ouvre la fiche), Téléphone, Expérience, Type de décoration, puis les dates : « Ajouté le » (tri par défaut, la plus récente d'abord) et « Modifié
// le ». « Temps de création » et « Modifié le » sont masquées par défaut (`use-decorators-table.ts`).
// L'id d'une colonne triable est un champ de `DECORATOR_SORT_FIELDS` (« Décorateur » se trie par nom) ; les
// autres déclarent `enableSorting: false`. La cellule « Décorateur » ouvre le panneau de détail. À construire
// une fois par page (`useMemo`) : une référence stable à TanStack Table.
const baseColumns = ({
  onOpen,
  onShowWorks,
  canUpdateWorks,
}: {
  canUpdateWorks: boolean
  // Ouvre le panneau de détail (référence stable : `useDecoratorPanel`) ; absent en vue mobile.
  onOpen?: (decoratorId: string) => void
  // Ouvre la fiche des réalisations ; absent sans `decorator:read`, et la colonne avec.
  onShowWorks?: (decorator: Decorator) => void
}) =>
  helper.columns([
    helper.accessor("lastName", {
      header: DECORATOR.column.decorator,
      meta: {
        label: DECORATOR.column.decorator,
        cellClassName: "min-w-[210px]",
      },
      cell: ({ row }) => (
        <DecoratorIdentityCell decorator={row.original} onOpen={onOpen} />
      ),
    }),
    ...(onShowWorks
      ? helper.columns([
          helper.accessor("worksCount", {
            header: DECORATOR.column.works,
            enableSorting: false,
            meta: {
              label: DECORATOR.column.works,
              headerClassName: "text-center",
              cellClassName: "text-center",
            },
            cell: ({ row }) => (
              <DecoratorWorksButton
                decorator={row.original}
                canAdd={canUpdateWorks}
                onOpen={onShowWorks}
              />
            ),
          }),
        ])
      : []),
    helper.accessor("phone", {
      header: DECORATOR.column.phone,
      enableSorting: false,
      meta: {
        label: DECORATOR.column.phone,
        cellClassName: `tabular-nums ${SOFT}`,
      },
      cell: ({ getValue }) => orNoValue(getValue()),
    }),
    helper.accessor("experience", {
      header: DECORATOR.column.experience,
      enableSorting: false,
      meta: { label: DECORATOR.column.experience, cellClassName: FREE_TEXT },
      cell: ({ getValue }) => (
        <span title={getValue() || undefined}>{orNoValue(getValue())}</span>
      ),
    }),
    helper.accessor("decorationType", {
      header: DECORATOR.column.decorationType,
      enableSorting: false,
      meta: {
        label: DECORATOR.column.decorationType,
        cellClassName: FREE_TEXT,
      },
      cell: ({ getValue }) => (
        <span title={getValue() || undefined}>{orNoValue(getValue())}</span>
      ),
    }),
    helper.accessor("averageCreationTime", {
      header: DECORATOR.column.averageCreationTime,
      enableSorting: false,
      meta: {
        label: DECORATOR.column.averageCreationTime,
        cellClassName: FREE_TEXT,
      },
      cell: ({ getValue }) => orNoValue(getValue()),
    }),
    helper.accessor("createdAt", {
      header: DECORATOR.column.createdAt,
      meta: { label: DECORATOR.column.createdAt, cellClassName: SOFT },
      cell: ({ getValue }) => formatDecoratorDate(getValue()),
    }),
    helper.accessor("updatedAt", {
      header: DECORATOR.column.updatedAt,
      meta: { label: DECORATOR.column.updatedAt, cellClassName: SOFT },
      cell: ({ getValue }) => formatDecoratorDate(getValue()),
    }),
  ])

// Les colonnes de la page : celles du tableau, puis la colonne d'actions (un seul composant, le menu « ⋮ » de
// la ligne) : « Ajouter des réalisations », « Changer la photo », « Modifier », puis **« Supprimer », toujours en dernier**
// (`convention-requetes.md`, « Actions de ligne »). Une action refusée par les droits est omise. Sans aucun
// droit d'action, la colonne n'existe pas. Les droits ne changent pas en cours de page : à construire une
// fois (`useMemo`) pour garder une référence stable à TanStack Table.
export function createDecoratorColumns({
  abilities,
  actions,
  onOpen,
}: {
  abilities: DecoratorAbilities
  actions: DecoratorRowActions
  onOpen?: (decoratorId: string) => void
}) {
  const columns = baseColumns({
    onOpen,
    onShowWorks: abilities.canViewWorks ? actions.showWorks : undefined,
    canUpdateWorks: abilities.canUpdateWorks,
  })
  const canAct =
    abilities.canUpdateWorks ||
    abilities.canUpdate ||
    abilities.canUpdatePhoto ||
    abilities.canDelete
  if (!canAct) return columns

  return [
    ...columns,
    createActionsColumn<Decorator>({
      getLabel: toFullName,
      getActions: (decorator) => [
        abilities.canUpdateWorks && (
          <AddDecoratorWorksAction
            key="add-works"
            decorator={decorator}
            onRequest={actions.addWorks}
          />
        ),
        abilities.canUpdatePhoto && (
          <ChangeDecoratorPhotoAction
            key="change-photo"
            decorator={decorator}
            onRequest={actions.changePhoto}
          />
        ),
        abilities.canUpdate && (
          <EditDecoratorAction
            key="edit"
            decorator={decorator}
            onRequest={actions.edit}
          />
        ),
        abilities.canDelete && (
          <DeleteDecoratorAction
            key="delete"
            decorator={decorator}
            onRequest={actions.remove}
          />
        ),
      ],
    }),
  ]
}
