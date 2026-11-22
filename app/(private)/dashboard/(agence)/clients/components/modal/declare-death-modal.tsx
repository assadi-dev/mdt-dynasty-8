"use client"

import { SkullIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { Switch } from "@/components/ui/switch"
import { CLIENT } from "@/constants/client"
import type { Client } from "@/features/clients/dto/schema"
import { cn } from "@/lib/utils"

import { useClientMutation } from "../../hooks/use-client-mutation"
import { toSelectedLabel } from "../../services/clients.utils"

// Contenu de la déclaration de décès, à ouvrir depuis l'action « Décès » de la barre de sélection.
// Il reçoit les clients cochés (un ou plusieurs : une seule route, `declareDeath`) et un
// interrupteur « État du décès » : sur OUI (par défaut) il déclare le décès, sur NON il le retire.
// `onDone` vide la sélection de la page. Le toast part de la mutation ; `mutateAsync` lève en cas
// d'échec, la fenêtre reste alors ouverte.
export function DeclareDeathModal({
  clients,
  onDone,
}: {
  clients: Client[]
  onDone: () => void
}) {
  const { declareDeath } = useClientMutation()
  const [isDead, setIsDead] = useState(true)

  async function confirm() {
    await declareDeath.mutateAsync({
      ids: clients.map((client) => client.id),
      isDead,
    })
    onDone()
  }

  return (
    <ConfirmModalContent
      icon={SkullIcon}
      title={CLIENT.dialog.deathTitle}
      description={toSelectedLabel(clients.length)}
      confirmLabel={CLIENT.button.confirm}
      pendingLabel={CLIENT.button.saving}
      onConfirm={confirm}
    >
      <label className="flex cursor-pointer items-center justify-between gap-4 border-b border-foreground/12 pb-5">
        <span className="flex items-center gap-3 text-sm font-medium text-foreground">
          <Switch
            aria-label={CLIENT.dialog.deathSwitch}
            checked={isDead}
            onCheckedChange={setIsDead}
          />
          {CLIENT.dialog.deathSwitch}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "rounded-md border px-3 py-1 text-xs font-bold",
            isDead
              ? "border-primary/30 bg-primary/16 text-gold"
              : "border-foreground/12 text-muted-foreground"
          )}
        >
          {isDead ? CLIENT.dialog.deathYes : CLIENT.dialog.deathNo}
        </span>
      </label>
    </ConfirmModalContent>
  )
}
