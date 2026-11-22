"use client"

import "react-photo-view/dist/react-photo-view.css"

import { ExpandIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"

import { CLIENT_DOCUMENT } from "@/constants/client-document"
import { useModalLock } from "@/hooks/use-modal-lock"

// La visionneuse plein écran de `react-photo-view` (déjà celle de la fiche publique d'un bien), en version contrôlée
// (`PhotoSlider`) : elle est chargée à la première ouverture seulement, côté navigateur. Elle gère le zoom (molette,
// double clic, pincement), le déplacement de l'image zoomée, Échap, et se ferme par un clic sur le fond ou en tirant
// l'image vers le bas.
const PhotoSlider = dynamic(
  () => import("react-photo-view").then((module) => module.PhotoSlider),
  { ssr: false }
)

// Un bouton de la barre de la visionneuse : la classe de `react-photo-view` (marge, opacité, curseur) sur un vrai
// `button`, qui se lit et s'atteint au clavier, avec une icône lucide en trait (la classe d'origine remplit en blanc).
function ZoomToolButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="PhotoView-Slider__toolbarIcon [&_svg]:size-6 [&_svg]:fill-none [&_svg]:text-white"
    >
      {children}
    </button>
  )
}

// L'image d'un document dans la fenêtre d'aperçu : affichée en entier, c'est un bouton — un clic l'ouvre dans la
// visionneuse plein écran, pour la lire en grand et zoomer.
//
// La visionneuse se pose sur la page, **hors de la fenêtre** : sans précaution, un clic sur son fond ou Échap fermerait
// aussi la fenêtre d'aperçu. `useModalLock` la tient fermée tant que la visionneuse est ouverte ; en la fermant, le
// focus revient sur l'image.
export function DocumentImage({
  src,
  alt,
  label,
}: {
  src: string
  alt: string
  label: string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  useModalLock(isOpen)

  // Échap ferme la visionneuse. La fenêtre d'aperçu garde le focus et reçoit la touche avant elle : on la prend en
  // phase de capture, sans la laisser descendre, pour que seule la visionneuse se ferme.
  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      event.stopPropagation()
      setIsOpen(false)
    }
    window.addEventListener("keydown", onKeyDown, true)
    return () => window.removeEventListener("keydown", onKeyDown, true)
  }, [isOpen])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        onClick={() => {
          setHasOpened(true)
          setIsOpen(true)
        }}
        className="group relative block w-full cursor-zoom-in focus-visible:shadow-lux-focus focus-visible:outline-none"
      >
        {/* Une image servie par la route des médias, de taille inconnue : `next/image` n'a rien à optimiser ici. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="mx-auto max-h-[60vh] w-auto max-w-full object-contain"
        />
        <span
          aria-hidden="true"
          className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-foreground/20 bg-background/65 px-2.5 py-1 text-[11px] text-foreground transition-colors group-hover:border-primary/50"
        >
          <ExpandIcon className="size-3 text-gold-soft" />
          {CLIENT_DOCUMENT.preview.zoomImageHint}
        </span>
      </button>

      {hasOpened ? (
        <PhotoSlider
          images={[{ key: src, src }]}
          visible={isOpen}
          onClose={() => setIsOpen(false)}
          afterClose={() => buttonRef.current?.focus()}
          toolbarRender={({ scale, onScale }) => (
            <>
              <ZoomToolButton
                label={CLIENT_DOCUMENT.preview.pdf.zoomOut}
                onClick={() => onScale(scale - 1)}
              >
                <ZoomOutIcon />
              </ZoomToolButton>
              <ZoomToolButton
                label={CLIENT_DOCUMENT.preview.pdf.zoomIn}
                onClick={() => onScale(scale + 1)}
              >
                <ZoomInIcon />
              </ZoomToolButton>
            </>
          )}
        />
      ) : null}
    </>
  )
}
