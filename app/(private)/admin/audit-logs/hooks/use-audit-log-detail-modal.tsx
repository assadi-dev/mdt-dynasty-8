"use client"

import { MOBILE_SHEET_CLASS } from "@/components/shared/Modals/mobile-sheet"
import type { AuditLog } from "@/features/audit/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import { AuditLogDetailModal } from "../components/modal/audit-log-detail-modal"

// Ouvre la fenêtre de détail d'une ligne (un clic sur la ligne du tableau ou sur sa carte). 600 px de large dès `sm`, dont le corps
// défile (en-tête et pied fixes) ; sous `sm`, une feuille du bas (le journal se consulte aussi sur mobile). Une simple consultation :
// un clic à côté la ferme.
const CONTENT_CLASS = cn(
  "sm:max-h-[calc(100dvh-4rem)] sm:max-w-[600px] sm:grid-rows-[auto_minmax(0,1fr)_auto]",
  MOBILE_SHEET_CLASS
)

export function useAuditLogDetailModal() {
  const { open } = useModalController()

  return (log: AuditLog) =>
    open({
      components: <AuditLogDetailModal log={log} />,
      size: "lg",
      contentClassName: CONTENT_CLASS,
    })
}
