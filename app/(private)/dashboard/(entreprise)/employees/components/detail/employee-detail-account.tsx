import { AtSignIcon, CopyIcon } from "lucide-react"

import { DetailSection } from "@/components/shared/DetailPanel/detail-section"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { cn } from "@/lib/utils"

// Le compte de connexion de l'employé : son identifiant et l'état du compte (actif, ou suspendu tant
// que son blocage court). Pas de lien « Gérer dans Comptes » (maquette) : la page n'existe pas
// encore.
// L'email se copie d'un clic (`onCopyEmail`, qui écrit dans le presse-papiers et notifie) : tout le côté
// gauche de la zone est le bouton, « Copier » s'affiche en info-bulle au survol et au focus, et une
// icône de copie apparaît au bout de l'email pour dire qu'on peut cliquer. L'état du compte reste à
// part : il n'est pas copiable.
export function EmployeeDetailAccount({
  employee,
  onCopyEmail,
}: {
  employee: Employee
  onCopyEmail: (email: string) => void
}) {
  const { account } = employee

  return (
    <DetailSection title={EMPLOYEE.detail.account}>
      {account ? (
        <>
          <div className="flex items-center gap-2.5 rounded-[9px] bg-lux-cream/8 px-2.5 py-[9px]">
            <Tooltip>
              <TooltipTrigger
                type="button"
                aria-label={`${EMPLOYEE.detail.copyEmail} ${account.email}`}
                onClick={() => onCopyEmail(account.email)}
                className="group/email -mx-1.5 -my-1 flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1 text-left transition-colors duration-200 outline-none hover:bg-lux-cream/8 focus-visible:shadow-lux-focus motion-reduce:transition-none"
              >
                <AtSignIcon
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-lux-muted"
                />
                <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-lux-cream">
                  {account.email}
                </span>
                {/* L'icône n'apparaît qu'au survol et au focus : elle dit « cliquez pour copier ». */}
                <CopyIcon
                  aria-hidden="true"
                  className="size-3 shrink-0 text-lux-muted opacity-0 transition-opacity duration-200 group-hover/email:opacity-100 group-focus-visible/email:opacity-100 motion-reduce:transition-none"
                />
              </TooltipTrigger>
              <TooltipContent side="top">
                {EMPLOYEE.detail.copyTooltip}
              </TooltipContent>
            </Tooltip>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-[5px] rounded-full px-2 py-0.5 text-[10.5px] leading-none font-semibold",
                account.suspended
                  ? "bg-lux-alert/12 text-lux-alert-soft"
                  : "bg-emerald-400/12 text-emerald-300"
              )}
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
              />
              {account.suspended
                ? EMPLOYEE.detail.accountSuspended
                : EMPLOYEE.detail.accountActive}
            </span>
          </div>
          <p className="text-[11px] leading-snug text-lux-muted">
            {EMPLOYEE.detail.accountHint}
          </p>
        </>
      ) : (
        <p className="text-[12px] text-lux-muted italic">
          {EMPLOYEE.detail.noAccount}
        </p>
      )}
    </DetailSection>
  )
}
