import { describe, expect, test } from "vitest"

import { MEDIA_URL, toMediaUrl } from "../media-url"

describe("toMediaUrl", () => {
  test("l'adresse de la route des médias, avec la clé en paramètre", () => {
    expect(toMediaUrl("photos/1761218400000.webp")).toBe(
      "/api/v1/media?key=photos%2F1761218400000.webp"
    )
    expect(MEDIA_URL).toBe("/api/v1/media")
  })

  test("la clé est encodée : un nom avec des espaces ou des caractères réservés ne casse pas l'adresse", () => {
    const url = toMediaUrl("photos/été & plage #1.jpg")
    // Dans la valeur de `key`, ni espace, ni « & », ni « # » écrits tels quels.
    expect(url.split("?key=")[1]).not.toMatch(/[ &#]/)
    // La route relit la clé telle qu'elle était.
    expect(new URL(url, "http://localhost").searchParams.get("key")).toBe(
      "photos/été & plage #1.jpg"
    )
  })

  test("c'est une adresse relative : le cookie de session part avec la requête", () => {
    expect(toMediaUrl("photos/a.jpg").startsWith("/")).toBe(true)
  })
})
