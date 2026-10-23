"use client"

import { LockIcon, ShieldCheckIcon, UsersIcon } from "lucide-react"
import { AnimatePresence } from "motion/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ROLE } from "@/constants/role"
import type { RoleListItem } from "@/features/roles/dto/schema"
import type { Resource } from "@/features/roles/entities/permissions"

import type { useRoleEditor } from "../../hooks/use-role-editor"
import {
  countActions,
  countPages,
  describeChange,
  TOTAL_PERMISSIONS,
} from "../../services/roles.utils"
import type { RoleAbilities } from "../../types/role"
import { PermissionPicker } from "./permission-picker"
import { PermissionSummary } from "./permission-summary"
import { PublishBar } from "./publish-bar"
import { RoleEditorHeader } from "./role-editor-header"
import { RoleMembers } from "./role-members"

const TAB_TRIGGER =
  "h-auto flex-none gap-2 rounded-none px-0.5 pb-3 text-sm text-lux-muted after:bg-lux-gold hover:text-lux-cream data-active:text-lux-gold dark:text-lux-muted dark:data-active:text-lux-gold"

// Pourquoi le rôle est en lecture seule, selon le cas.
function readOnlyReason(role: RoleListItem, canUpdate: boolean) {
  if (role.kind !== "custom") return ROLE.readOnly[role.kind]
  return canUpdate ? ROLE.readOnly.custom : ROLE.readOnly.noPermission
}

// L'éditeur d'un rôle (maquettes `tKGJU`, `HJ6gZ`, `Y4iBl`), à droite du panneau des rôles : en-tête,
// onglets « Permissions » et « Membres ». Sous « Permissions » : la liste en cascade des actions, puis
// le récapitulatif toujours affiché. Un rôle que l'utilisateur ne peut pas modifier est en lecture
// seule : bannière, liste verrouillée. Les modifications attendent « Enregistrer le rôle » (barre en
// bas). À rendre avec `key={role.id}` : l'onglet et la liste repartent à zéro d'un rôle à l'autre.
//
// Sur tablette et desktop (`fit-screen`), l'éditeur tient dans la fenêtre : en-tête, onglets et liste
// restent en place, seul le récapitulatif (ou la liste des membres) défile. Sur un écran trop bas
// (smartphone à l'horizontale), la page entière défile.
export function RoleEditor({
  role,
  abilities,
  editor,
  onDuplicate,
  onDelete,
}: {
  role: RoleListItem
  abilities: RoleAbilities
  editor: ReturnType<typeof useRoleEditor>
  onDuplicate: () => void
  onDelete: () => void
}) {
  const [tab, setTab] = useState("permissions")
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerPage, setPickerPage] = useState<Resource | null>(null)

  const editable = abilities.canUpdate && role.editable
  const pages = countPages(editor.permissions)
  const [firstChange] = editor.changes

  function editPage(resource: Resource) {
    setPickerPage(resource)
    setPickerOpen(true)
  }

  return (
    <section
      aria-label={role.name}
      // 8rem : la topbar au-dessus de la page et la marge du bas du shell.
      className="flex min-w-0 flex-col gap-5 rounded-2xl border border-lux-cream/12 bg-lux-surface-1 p-5 fit-screen:h-[calc(100dvh-8rem)]"
    >
      <RoleEditorHeader
        role={role}
        name={editor.name}
        canRename={editable && role.kind === "custom"}
        onRename={editor.setName}
        onDuplicate={abilities.canCreate ? onDuplicate : undefined}
        onDelete={abilities.canDelete && role.editable ? onDelete : undefined}
      />

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(String(value))}
        className="fit-screen:min-h-0 fit-screen:flex-1"
      >
        <TabsList
          variant="line"
          className="h-auto w-full justify-start gap-6 border-b border-lux-cream/12 p-0"
        >
          <TabsTrigger value="permissions" className={TAB_TRIGGER}>
            <ShieldCheckIcon aria-hidden="true" />
            {ROLE.tab.permissions}
            <span className="rounded-full bg-lux-cream/8 px-1.5 py-0.5 text-[11px] tabular-nums">
              {countActions(editor.permissions)} / {TOTAL_PERMISSIONS}
            </span>
          </TabsTrigger>
          <TabsTrigger value="members" className={TAB_TRIGGER}>
            <UsersIcon aria-hidden="true" />
            {ROLE.tab.members}
            <span className="rounded-full bg-lux-cream/8 px-1.5 py-0.5 text-[11px] tabular-nums">
              {role.memberCount}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="permissions"
          className="flex flex-col gap-5 pt-5 fit-screen:min-h-0"
        >
          {editable ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-xs font-medium text-lux-muted">
                  {ROLE.editor.actionsLabel}
                </p>
                <p className="text-xs text-lux-text-dim">
                  {ROLE.editor.actionsHint}
                </p>
              </div>
              <PermissionPicker
                permissions={editor.permissions}
                saved={role.permissions}
                grantable={abilities.grantable}
                page={pickerPage}
                onPageChange={setPickerPage}
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                onToggle={editor.toggle}
                onSetMany={editor.setMany}
                onSetAll={editor.setAll}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3 rounded-xl border border-lux-gold/30 bg-lux-gold/8 p-4">
              <p className="flex items-center gap-2 text-sm text-lux-gold-soft">
                <LockIcon aria-hidden="true" className="size-4 shrink-0" />
                <span>
                  <span className="font-semibold">{ROLE.readOnly.title}</span> —{" "}
                  {readOnlyReason(role, abilities.canUpdate)}
                </span>
              </p>
              <p className="text-xs text-lux-text-dim">
                {countActions(role.permissions)} {ROLE.action.many} ·{" "}
                {pages.granted} {ROLE.editor.pageMany} ·{" "}
                {countActions(role.permissions) === TOTAL_PERMISSIONS
                  ? ROLE.editor.allGranted
                  : ROLE.editor.actionsReadOnly.toLowerCase()}
              </p>
              {abilities.canCreate ? (
                <div className="flex flex-col items-start gap-1.5">
                  <p className="text-xs text-lux-text-dim">
                    {ROLE.readOnly.hint}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onDuplicate}
                    className="h-9 rounded-md px-3"
                  >
                    {ROLE.button.duplicateRole}
                  </Button>
                </div>
              ) : null}
            </div>
          )}

          <PermissionSummary
            permissions={editor.permissions}
            onEditPage={editable ? editPage : undefined}
          />
        </TabsContent>

        <TabsContent
          value="members"
          className="pt-5 fit-screen:min-h-0 fit-screen:overflow-y-auto"
        >
          <RoleMembers roleId={role.id} />
        </TabsContent>
      </Tabs>

      <AnimatePresence>
        {editable && editor.isDirty && firstChange ? (
          <PublishBar
            key="publish"
            count={editor.changes.length}
            detail={describeChange(role.name, firstChange)}
            isSaving={editor.isSaving}
            onDiscard={editor.discard}
            onSave={editor.save}
          />
        ) : null}
      </AnimatePresence>
    </section>
  )
}
