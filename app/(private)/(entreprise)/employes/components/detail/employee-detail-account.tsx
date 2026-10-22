import { AtSignIcon } from "lucide-react"

import { EMPLOYEE } from "@/constants/employee"
import type { Employee } from "@/features/employees/dto/schema"
import { cn } from "@/lib/utils"

import { DetailSection } from "./employee-detail-section"

// Le compte de connexion de l'employé : son identifiant et l'état du compte (actif, ou suspendu tant
// que son blocage court). Pas de lien « Gérer dans Comptes » (maquette) : la page n'existe pas
// encore.
export function EmployeeDetailAccount({ employee }: { employee: Employee }) {
  const { account } = employee

  return (
    <DetailSection title={EMPLOYEE.detail.account}>
      {account ? (
        <>
          <div className="flex items-center gap-2.5 rounded-[9px] bg-lux-cream/8 px-2.5 py-[9px]">
            <AtSignIcon
              aria-hidden="true"
              className="size-3.5 shrink-0 text-lux-muted"
            />
            <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-lux-cream">
              {account.email}
            </span>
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
