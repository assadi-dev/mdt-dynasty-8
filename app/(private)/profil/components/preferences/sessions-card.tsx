"use client"

import { MonitorSmartphoneIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { Button } from "@/components/ui/button"

import { useSignOutEverywhere } from "../../hooks/use-sign-out-everywhere"
import { GOLD_OUTLINE_BUTTON } from "../form/form-styles"
import { SectionCard } from "../section-card"

export function SessionsCard() {
  const { signOutEverywhere, isPending } = useSignOutEverywhere()

  return (
    <SectionCard
      icon={MonitorSmartphoneIcon}
      title="Appareils connectés"
      description="Fermez votre session partout, y compris sur cet appareil. Utile si vous avez oublié de vous déconnecter ailleurs."
    >
      <div>
        <Button
          type="button"
          variant="outline"
          onClick={signOutEverywhere}
          disabled={isPending}
          className={GOLD_OUTLINE_BUTTON}
        >
          {isPending && <LoaderSpinner />}
          {isPending ? "Déconnexion…" : "Se déconnecter de tous les appareils"}
        </Button>
      </div>
    </SectionCard>
  )
}
