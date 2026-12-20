import { act, render, screen } from "@testing-library/react"
import { beforeEach, expect, test, vi } from "vitest"

import { Carousel, CarouselNext, CarouselPrevious } from "../carousel"

// Un faux Embla : jsdom ne mesure rien, la vraie piste n'aurait jamais de quoi défiler. Il garde ses écouteurs, pour
// les prévenir à la main et vérifier qu'ils sont tous retirés.
const embla = vi.hoisted(() => {
  type Listener = (api: unknown) => void
  const listeners = new Map<string, Set<Listener>>()
  const state = { prev: false, next: true }
  const api = {
    canScrollPrev: () => state.prev,
    canScrollNext: () => state.next,
    scrollPrev: () => {},
    scrollNext: () => {},
    on: (event: string, listener: Listener) => {
      if (!listeners.has(event)) listeners.set(event, new Set())
      listeners.get(event)!.add(listener)
    },
    off: (event: string, listener: Listener) => {
      listeners.get(event)?.delete(listener)
    },
  }
  // Comme Embla : l'écouteur reçoit l'instance.
  const emit = (event: string) =>
    listeners.get(event)?.forEach((listener) => listener(api))
  const count = () =>
    [...listeners.values()].reduce((total, set) => total + set.size, 0)
  return { api, state, emit, count, listeners }
})
vi.mock("embla-carousel-react", () => ({
  default: () => [() => {}, embla.api],
}))

beforeEach(() => {
  embla.listeners.clear()
  Object.assign(embla.state, { prev: false, next: true })
})

const previous = () => screen.getByRole("button", { name: "Previous slide" })
const next = () => screen.getByRole("button", { name: "Next slide" })

function renderCarousel() {
  return render(
    <Carousel>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  )
}

test("les flèches disent dès l'affichage de quel côté la piste peut défiler", () => {
  renderCarousel()

  expect(previous()).toBeDisabled()
  expect(next()).toBeEnabled()
})

test.each(["select", "reInit"])("les flèches suivent « %s »", (event) => {
  renderCarousel()

  act(() => {
    Object.assign(embla.state, { prev: true, next: false })
    embla.emit(event)
  })

  expect(previous()).toBeEnabled()
  expect(next()).toBeDisabled()
})

test("le carrousel retiré n'écoute plus Embla", () => {
  const { unmount } = renderCarousel()
  expect(embla.count()).toBeGreaterThan(0)

  unmount()

  expect(embla.count()).toBe(0)
})
