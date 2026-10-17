"use client"

import { Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"

import { DeleteAccountModal } from "../modal/delete-account-modal"
import { SectionCard } from "../section-card"

// `isAdmin` : la règle du dernier Admin ne concerne que les comptes du rôle système, elle
// n'est rappelée qu'à eux.
export function DeleteAccountCard({ isAdmin }: { isAdmin: boolean }) {
  return (
    <SectionCard
      icon={Trash2Icon}
      title="Supprimer mon compte"
      description="Une action définitive, à réserver au cas où vous quittez l'agence."
      className="border-lux-alert-soft/25 xl:col-span-2"
    >
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-lux-text-soft marker:text-lux-alert-soft">
        <li>Votre accès est supprimé immédiatement, sur tous vos appareils.</li>
        <li>
          Votre fiche employé est archivée : elle reste dans l&apos;historique
          de l&apos;agence.
        </li>
        {isAdmin ? (
          <li>Le dernier compte Admin ne peut pas être supprimé.</li>
        ) : null}
        <li>Cette action est irréversible.</li>
      </ul>
      <div>
        <DeleteAccountModal
          trigger={
            <Button
              type="button"
              variant="destructive"
              className="h-10 rounded-md px-5"
            >
              <Trash2Icon />
              Supprimer mon compte
            </Button>
          }
        />
      </div>
    </SectionCard>
  )
}
