"use client"

import { LockIcon } from "lucide-react"
import { useId } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Champ en lecture seule (grade, IBAN) : visible mais non modifiable par l'employé.
// `readOnly` plutôt que `disabled` : le champ reste atteignable au clavier et lu par les
// lecteurs d'écran.
export function LockedField({
  label,
  value,
}: {
  label: string
  value: string
}) {
  const id = useId()

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-fg-2">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          readOnly
          value={value}
          className="h-11 cursor-not-allowed rounded-md border-foreground/8 bg-background px-3.5 pr-10 text-meta focus-visible:border-foreground/20 focus-visible:ring-0 dark:bg-background"
        />
        <LockIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-meta"
        />
      </div>
    </div>
  )
}
