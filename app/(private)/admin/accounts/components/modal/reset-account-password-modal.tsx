"use client"

import { CopyIcon, KeyRoundIcon } from "lucide-react"
import { useState } from "react"

import { ConfirmModalContent } from "@/components/shared/Modals/confirm-modal-content"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { Button } from "@/components/ui/button"
import { ACCOUNT } from "@/constants/account"
import type { Account } from "@/features/accounts/dto/schema"
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard"
import { useModalController } from "@/hooks/use-modal-controller"
import { toFullName } from "@/lib/full-name"

import { useAccountMutation } from "../../hooks/use-account-mutation"

// Contenu de la fenêtre « Réinitialiser le mot de passe », à passer à `useModalController().open()`.
// Deux temps : la confirmation (l'administrateur ne choisit jamais le mot de passe, et les sessions
// du compte sont fermées), puis le mot de passe généré, **montré une seule fois**, avec de quoi le
// copier. Un échec laisse la confirmation ouverte (le toast part de la mutation).
export function ResetAccountPasswordModal({ account }: { account: Account }) {
  const { close } = useModalController()
  const { resetPassword } = useAccountMutation()
  const copy = useCopyToClipboard()
  const [password, setPassword] = useState<string | null>(null)

  if (password === null) {
    return (
      <ConfirmModalContent
        icon={KeyRoundIcon}
        title={ACCOUNT.resetPassword.title}
        description={ACCOUNT.resetPassword.description}
        confirmLabel={ACCOUNT.button.confirmResetPassword}
        pendingLabel={ACCOUNT.button.resettingPassword}
        closeOnConfirm={false}
        onConfirm={async () => {
          const result = await resetPassword.mutateAsync(account.employeeId)
          setPassword(result.temporaryPassword)
        }}
      >
        <p className="rounded-md border border-lux-cream/12 bg-lux-surface-1 px-3.5 py-3 text-sm text-lux-text-soft">
          {toFullName(account)} · {account.email}
        </p>
      </ConfirmModalContent>
    )
  }

  return (
    <FormModalContent
      icon={KeyRoundIcon}
      title={ACCOUNT.resetPassword.resultTitle}
      description={ACCOUNT.resetPassword.resultDescription}
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-2 rounded-md border border-lux-gold/25 bg-lux-gold/8 py-2 pr-2 pl-3.5">
          <span className="sr-only">{ACCOUNT.resetPassword.password}</span>
          <code className="min-w-0 flex-1 truncate font-mono text-[15px] tracking-wide text-lux-cream">
            {password}
          </code>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={ACCOUNT.resetPassword.copy}
            onClick={() =>
              copy(password, {
                success: ACCOUNT.resetPassword.copied,
                error: ACCOUNT.resetPassword.copyFailed,
              })
            }
          >
            <CopyIcon />
          </Button>
        </div>
        <div className="flex sm:justify-end">
          <Button
            type="button"
            onClick={close}
            className="h-10 rounded-md px-5 font-semibold"
          >
            {ACCOUNT.button.done}
          </Button>
        </div>
      </div>
    </FormModalContent>
  )
}
