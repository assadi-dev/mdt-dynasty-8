import { createDataTableColumnHelper } from "@/components/shared/DataTable/data-table-features"
import { createActionsColumn } from "@/components/shared/DataTable/data-table-row-actions"
import { GradeBadge } from "@/components/shared/Roles/grade-badge"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"
import { toFullName } from "@/lib/full-name"

import type { AccountRowActions } from "../../hooks/use-account-row-actions"
import {
  formatAccountDate,
  formatAccountDateTime,
  isOwnAccount,
} from "../../services/accounts.utils"
import type { AccountAbilities } from "../../types/account"
import { AccountIdentityCell, AccountStatusBadge } from "./account-cells"
import { ChangeAccountRoleAction } from "./change-account-role-action"
import { DeleteAccountAction } from "./delete-account-action"
import { EditAccountAction } from "./edit-account-action"
import { LiftAccountSuspensionAction } from "./lift-account-suspension-action"
import { ResetAccountPasswordAction } from "./reset-account-password-action"
import { RevokeAccountSessionsAction } from "./revoke-account-sessions-action"
import { SuspendAccountAction } from "./suspend-account-action"

const helper = createDataTableColumnHelper<Account>()

const DATE_CELL = "tabular-nums text-lux-text-soft"

// Les colonnes de la maquette `XrvD4` (Compte, Rôle, Statut, Connexion), puis « Créé le » (tri par
// défaut, le plus récent d'abord). L'id d'une colonne triable est un champ de `ACCOUNT_SORT_FIELDS`
// (« Compte » se trie par nom) ; les autres déclarent `enableSorting: false`. Les colonnes se
// construisent une fois par page (`useMemo`) : une référence stable à TanStack Table.
const baseColumns = (currentUserId: string) =>
  helper.columns([
    helper.accessor("lastName", {
      header: ACCOUNT.column.account,
      meta: { label: ACCOUNT.column.account, cellClassName: "min-w-[240px]" },
      cell: ({ row }) => (
        <AccountIdentityCell
          account={row.original}
          isSelf={isOwnAccount(row.original, currentUserId)}
        />
      ),
    }),
    helper.display({
      id: "role",
      header: ACCOUNT.column.role,
      enableSorting: false,
      meta: { label: ACCOUNT.column.role },
      cell: ({ row }) => (
        <GradeBadge role={row.original.role} emptyLabel={ACCOUNT.noRole} />
      ),
    }),
    helper.display({
      id: "status",
      header: ACCOUNT.column.status,
      enableSorting: false,
      meta: { label: ACCOUNT.column.status },
      cell: ({ row }) => (
        <AccountStatusBadge suspended={row.original.suspended} />
      ),
    }),
    helper.accessor("lastSignInAt", {
      header: ACCOUNT.column.lastSignInAt,
      meta: { label: ACCOUNT.column.lastSignInAt, cellClassName: DATE_CELL },
      cell: ({ getValue }) => {
        const date = getValue()
        return date ? formatAccountDateTime(date) : ACCOUNT.neverSignedIn
      },
    }),
    helper.accessor("createdAt", {
      header: ACCOUNT.column.createdAt,
      meta: { label: ACCOUNT.column.createdAt, cellClassName: DATE_CELL },
      cell: ({ getValue }) => formatAccountDate(getValue()),
    }),
  ])

// Les colonnes de la page : celles du tableau, puis la colonne d'actions (le menu « ⋮ »). Dans
// l'ordre : l'état du compte (« Suspendre », ou « Lever la suspension » pour un compte suspendu),
// « Attribuer un rôle », « Réinitialiser le mot de passe », « Déconnecter tous les appareils », puis
// « Modifier » (la fiche, comme sur la page Employés) et **« Supprimer », toujours en dernier** (le
// compte part avec sa fiche, archivée). Une action refusée par les droits est omise ; **le compte
// connecté n'en a aucune** (« Mon profil » s'en charge, et l'API refuserait). Sans aucun droit
// d'action, la colonne n'existe pas. Les droits ne changent pas en cours de page : à construire une
// fois (`useMemo`).
export function createAccountColumns({
  abilities,
  actions,
}: {
  abilities: AccountAbilities
  actions: AccountRowActions
}) {
  const columns = baseColumns(abilities.currentUserId)
  const canAct =
    abilities.canSuspend ||
    abilities.canLift ||
    abilities.canChangeRole ||
    abilities.canResetPassword ||
    abilities.canRevokeSessions ||
    abilities.canEdit ||
    abilities.canDelete
  if (!canAct) return columns

  return [
    ...columns,
    createActionsColumn<Account>({
      getLabel: toFullName,
      getActions: (account) =>
        isOwnAccount(account, abilities.currentUserId)
          ? []
          : [
              abilities.canSuspend && !account.suspended && (
                <SuspendAccountAction
                  key="suspend"
                  account={account}
                  onRequest={actions.suspend}
                />
              ),
              abilities.canLift && account.suspended && (
                <LiftAccountSuspensionAction
                  key="lift"
                  account={account}
                  onRequest={actions.lift}
                />
              ),
              abilities.canChangeRole && (
                <ChangeAccountRoleAction
                  key="change-role"
                  account={account}
                  onRequest={actions.changeRole}
                />
              ),
              abilities.canResetPassword && (
                <ResetAccountPasswordAction
                  key="reset-password"
                  account={account}
                  onRequest={actions.resetPassword}
                />
              ),
              abilities.canRevokeSessions && (
                <RevokeAccountSessionsAction
                  key="revoke-sessions"
                  account={account}
                  onRequest={actions.revokeSessions}
                />
              ),
              abilities.canEdit && (
                <EditAccountAction
                  key="edit"
                  account={account}
                  onRequest={actions.edit}
                />
              ),
              abilities.canDelete && (
                <DeleteAccountAction
                  key="delete"
                  account={account}
                  onRequest={actions.remove}
                />
              ),
            ],
    }),
  ]
}
