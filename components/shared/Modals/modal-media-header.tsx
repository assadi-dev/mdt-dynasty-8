import { ModalHeader } from "./modal-header"

// Mise en page commune aux en-têtes « média » (`AvatarModalHeader`, `IconModalHeader`) : un
// visuel à gauche, puis le titre et la description. Le titre est un `DialogTitle` (via
// `ModalHeader`) : il nomme la fenêtre pour les technologies d'assistance.
export function ModalMediaHeader({
  media,
  title,
  description,
}: {
  media: React.ReactNode
  title: string
  description?: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-4">
      {media}
      <ModalHeader title={title} description={description} />
    </div>
  )
}
