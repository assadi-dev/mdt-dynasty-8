// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { ENV } from "@/core/env"

import { UploadsWriteRepositoriesImpl } from "../repositories/write"

vi.mock("@/core/env", () => ({ ENV: { UPLOAD_CHUNK_DIR: "" } }))

const bytes = (text: string) => new TextEncoder().encode(text)
const STAMP = 1760875200000

let sandbox: string
let chunk: string

beforeEach(async () => {
  sandbox = await mkdtemp(path.join(tmpdir(), "uploads-"))
  chunk = path.join(sandbox, "chunk")
  // Le dossier d'attente se résout depuis la racine du projet (`path.join(process.cwd(), …)`) : la racine
  // est ici le dossier temporaire, jamais le dépôt.
  vi.spyOn(process, "cwd").mockReturnValue(sandbox)
  ENV.UPLOAD_CHUNK_DIR = "chunk"
})

afterEach(async () => {
  vi.restoreAllMocks()
  await rm(sandbox, { recursive: true, force: true })
})

describe("save", () => {
  test("écrit le fichier à {timestamp}/{timestamp}.{extension} et rend son nom et son chemin", async () => {
    const { key, savedPath } = await UploadsWriteRepositoriesImpl.save({
      timestamp: STAMP,
      extension: "jpg",
      bytes: bytes("contenu"),
    })

    expect(key).toBe(`${STAMP}.jpg`)
    expect(savedPath).toBe(`${STAMP}/${STAMP}.jpg`)
    expect(await readFile(path.join(chunk, savedPath), "utf8")).toBe("contenu")
    expect(await readdir(chunk)).toEqual([String(STAMP)])
    expect(await readdir(path.join(chunk, String(STAMP)))).toEqual([
      `${STAMP}.jpg`,
    ])
  })

  test("crée le dossier d'attente s'il n'existe pas, et s'en sert tel quel s'il existe déjà", async () => {
    await UploadsWriteRepositoriesImpl.save({
      timestamp: STAMP,
      extension: "png",
      bytes: bytes("un"),
    })
    await UploadsWriteRepositoriesImpl.save({
      timestamp: STAMP + 5000,
      extension: "png",
      bytes: bytes("deux"),
    })

    expect(await readdir(chunk)).toEqual([String(STAMP), String(STAMP + 5000)])
  })

  test("deux fichiers dans la même milliseconde ne s'écrasent pas : le second prend la milliseconde suivante", async () => {
    const first = await UploadsWriteRepositoriesImpl.save({
      timestamp: STAMP,
      extension: "jpg",
      bytes: bytes("premier"),
    })
    const second = await UploadsWriteRepositoriesImpl.save({
      timestamp: STAMP,
      extension: "png",
      bytes: bytes("second"),
    })

    expect(first.savedPath).toBe(`${STAMP}/${STAMP}.jpg`)
    expect(second.savedPath).toBe(`${STAMP + 1}/${STAMP + 1}.png`)
    expect(second.key).toBe(`${STAMP + 1}.png`)
    expect(await readFile(path.join(chunk, first.savedPath), "utf8")).toBe(
      "premier"
    )
    expect(await readFile(path.join(chunk, second.savedPath), "utf8")).toBe(
      "second"
    )
  })

  test("des envois simultanés sur la même milliseconde obtiennent chacun une clé à eux", async () => {
    const saved = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        UploadsWriteRepositoriesImpl.save({
          timestamp: STAMP,
          extension: "jpg",
          bytes: bytes(`fichier ${index}`),
        })
      )
    )

    expect(new Set(saved.map((entry) => entry.key)).size).toBe(8)
    for (const [index, { savedPath }] of saved.entries()) {
      expect(await readFile(path.join(chunk, savedPath), "utf8")).toBe(
        `fichier ${index}`
      )
    }
  })

  test("le dossier d'attente se résout depuis la racine du projet : rien n'est écrit en dehors", async () => {
    await UploadsWriteRepositoriesImpl.save({
      timestamp: STAMP,
      extension: "jpg",
      bytes: bytes("relatif"),
    })

    expect(await readdir(sandbox)).toEqual(["chunk"])
  })

  test("n'écrit que dans le dossier d'attente : le nom et le chemin ne contiennent que des chiffres, un point et l'extension", async () => {
    const { key, savedPath } = await UploadsWriteRepositoriesImpl.save({
      timestamp: STAMP,
      extension: "jpg",
      bytes: bytes("x"),
    })

    expect(key).toMatch(/^\d+\.[a-z]+$/)
    expect(savedPath).toMatch(/^\d+\/\d+\.[a-z]+$/)
    expect(savedPath).not.toContain("..")
  })

  test("si l'écriture échoue, le dossier réservé est retiré et l'erreur remonte", async () => {
    await expect(
      UploadsWriteRepositoriesImpl.save({
        timestamp: STAMP,
        extension: "jpg",
        bytes: undefined as never,
      })
    ).rejects.toThrow()

    expect(await readdir(chunk)).toEqual([])
  })

  test("si le dossier d'attente est impossible à créer, l'erreur du disque remonte", async () => {
    // Un fichier à la place du dossier : mkdir échoue (ENOTDIR / EEXIST sur le parent).
    const { writeFile } = await import("node:fs/promises")
    await writeFile(chunk, "je suis un fichier")

    await expect(
      UploadsWriteRepositoriesImpl.save({
        timestamp: STAMP,
        extension: "jpg",
        bytes: bytes("x"),
      })
    ).rejects.toThrow()
  })
})
