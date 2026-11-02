import { vi } from "vitest"

// jsdom ne charge aucune image : le chargement (`onload` / `onerror`) est simulé, comme Base UI l'attend
// (`new window.Image()`, puis `src`). `imageState.outcome` dit si l'image « charge » ou « échoue ».
export const imageState = { outcome: "load" as "load" | "error" }

export class FakeImage {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  complete = false
  naturalWidth = 0
  crossOrigin: string | null = null
  referrerPolicy = ""
  set src(_value: string) {
    queueMicrotask(() =>
      imageState.outcome === "load" ? this.onload?.() : this.onerror?.()
    )
  }
}

// À appeler dans `beforeEach` ; `afterEach(() => vi.unstubAllGlobals())` remet le vrai `Image`.
export function stubImageLoading(outcome: "load" | "error" = "load") {
  imageState.outcome = outcome
  vi.stubGlobal("Image", FakeImage)
}
