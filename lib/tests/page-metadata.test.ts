// @vitest-environment node
import { describe, expect, test, vi } from "vitest"

import { generateTitleMetadata } from "../page-metadata"

vi.mock("@/core/env", () => ({ ENV: { APP_NAME: "Dynasty 8" } }))

describe("generateTitleMetadata", () => {
  test("sans adresse ni image : le titre et la description seuls (l'image du site reste héritée)", () => {
    expect(
      generateTitleMetadata({ title: "Biens", description: "Texte" })
    ).toStrictEqual({ title: "Dynasty 8 - Biens", description: "Texte" })
  })

  test("`canonical` donne l'adresse de référence", () => {
    expect(
      generateTitleMetadata({ title: "Biens", canonical: "/properties" })
        .alternates
    ).toEqual({ canonical: "/properties" })
  })

  test("`shareImage` remplace la carte du site, sans perdre ce qui vaut pour tout le site", () => {
    const shareImage = { url: "/api/v1/media?key=a.webp", alt: "Villa" }
    const metadata = generateTitleMetadata({
      title: "Villa",
      canonical: "/properties/1",
      shareImage,
    })

    expect(metadata.openGraph).toEqual({
      type: "website",
      locale: "fr_FR",
      siteName: "Dynasty 8",
      url: "/properties/1",
      images: [shareImage],
    })
    expect(metadata.twitter).toEqual({
      card: "summary_large_image",
      images: [shareImage],
    })
  })
})
