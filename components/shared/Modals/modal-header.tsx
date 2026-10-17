import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

// Titre et description d'une fenêtre, reliés à elle pour les technologies d'assistance.
// Commun au contenu « formulaire » et au contenu « confirmation ».
export function ModalHeader({
  title,
  description,
}: {
  title: string
  description?: React.ReactNode
}) {
  return (
    <DialogHeader>
      <DialogTitle className="text-base font-semibold text-lux-cream">
        {title}
      </DialogTitle>
      {description ? (
        <DialogDescription className="text-lux-muted">
          {description}
        </DialogDescription>
      ) : null}
    </DialogHeader>
  )
}
