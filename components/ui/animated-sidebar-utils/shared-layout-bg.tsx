"use client"

import { cn } from "cn"
import { motion, useReducedMotion } from "motion/react"
import {
  forwardRef,
  useRef,
  useState,
  type ElementType,
  type HTMLAttributes,
  type PointerEvent,
} from "react"

import { SPRING_LAYOUT } from "./ease"

const ITEM_SELECTOR = '[data-slot="sidebar-menu-item"]'
const SUBMENU_SELECTOR = '[data-slot="sidebar-menu-sub"]'
// Durée pendant laquelle le pill reste sur l'item cliqué : le temps qu'un sous-menu se
// déplie. Pendant ce dépliage, les sous-items (masqués par clip-path) ne captent pas le
// pointeur, qui tomberait sur l'item glissant dessous.
const CLICK_LOCK_MS = 350

type SharedLayoutBgProps = HTMLAttributes<HTMLElement> & {
  as?: "ul" | "div"
  // Retrait horizontal du pill par rapport au conteneur, en px.
  inset?: number
  pillClassName?: string
  pillContainerClassName?: string
}

type Hover = { top: number; visible: boolean; jump: boolean }

// Fond de survol partagé : un seul pill glisse d'un item à l'autre au lieu d'un fond par
// item. Il ne suit que les items de premier niveau (pas les sous-menus) et apparaît sur
// place, sans glisser depuis sa dernière position, quand le pointeur entre dans la liste.
export const SharedLayoutBg = forwardRef<HTMLElement, SharedLayoutBgProps>(
  function SharedLayoutBg(
    {
      as = "div",
      inset = 0,
      pillClassName,
      pillContainerClassName,
      className,
      children,
      onPointerMove,
      onPointerLeave,
      onPointerDown,
      ...props
    },
    forwardedRef
  ) {
    const reduce = useReducedMotion() ?? false
    const lockedUntil = useRef(0)
    const [hover, setHover] = useState<Hover>({
      top: 0,
      visible: false,
      jump: true,
    })
    const Tag = as as ElementType
    const Pill = as === "ul" ? motion.li : motion.span

    const hide = () =>
      setHover((current) =>
        current.visible ? { ...current, visible: false } : current
      )

    const track = (event: PointerEvent<HTMLElement>) => {
      const target = event.target as Element
      const item = target.closest<HTMLElement>(ITEM_SELECTOR)
      if (
        !item ||
        item.parentElement !== event.currentTarget ||
        target.closest(SUBMENU_SELECTOR)
      ) {
        hide()
        return
      }
      const top = item.offsetTop
      setHover((current) =>
        current.visible && current.top === top
          ? current
          : { top, visible: true, jump: !current.visible }
      )
    }

    return (
      <Tag
        {...props}
        ref={forwardedRef}
        onPointerMove={(event: PointerEvent<HTMLElement>) => {
          onPointerMove?.(event)
          if (event.timeStamp < lockedUntil.current) return
          track(event)
        }}
        onPointerDown={(event: PointerEvent<HTMLElement>) => {
          onPointerDown?.(event)
          track(event)
          lockedUntil.current = event.timeStamp + CLICK_LOCK_MS
        }}
        onPointerLeave={(event: PointerEvent<HTMLElement>) => {
          onPointerLeave?.(event)
          hide()
        }}
        className={cn("relative", className)}
      >
        <Pill
          aria-hidden="true"
          role="presentation"
          initial={false}
          animate={{ y: hover.top, opacity: hover.visible ? 1 : 0 }}
          transition={{
            y: reduce || hover.jump ? { duration: 0 } : SPRING_LAYOUT,
            opacity: { duration: 0.15 },
          }}
          style={{ left: inset, right: inset }}
          className={cn(
            "pointer-events-none absolute inset-y-0 list-none",
            pillContainerClassName
          )}
        >
          <span className={cn("block size-full", pillClassName)} />
        </Pill>
        {children}
      </Tag>
    )
  }
)
