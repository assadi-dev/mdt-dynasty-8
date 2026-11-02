import { cn } from "@/lib/utils"

// Le cadre carré (1:1) de la photo de profil : la photo, ou les initiales en or sur fond or pâle quand il n'y
// en a pas. Même format que le recadrage de la fenêtre « Changer ma photo ».
export function ProfilePhotoFrame({
  src,
  alt = "",
  initials,
  className,
}: {
  src?: string | null
  alt?: string
  initials?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "grid aspect-square w-24 shrink-0 place-items-center overflow-hidden rounded-lg border border-lux-cream/12 bg-lux-gold/16",
        className
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- la photo vient de l'API (adresse signée) ou d'un `blob:`, pas d'un domaine à optimiser.
        <img src={src} alt={alt} className="size-full object-cover" />
      ) : (
        <span
          aria-hidden="true"
          className="text-2xl font-semibold tracking-wide text-lux-gold"
        >
          {initials}
        </span>
      )}
    </div>
  )
}
