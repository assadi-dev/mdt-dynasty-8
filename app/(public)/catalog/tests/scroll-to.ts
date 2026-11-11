import { fireEvent } from "@testing-library/react"

// Fait défiler la page jusqu'à `y` px, comme le navigateur : `scrollY` change, puis l'événement `scroll` part sur `window`.
export function scrollTo(y: number) {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true })
  fireEvent.scroll(window)
}
