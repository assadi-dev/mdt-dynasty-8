// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, test, vi } from "vitest"
import { z } from "zod"

import { ClientDocumentsServicesImpl } from "@/features/client-documents/services"
import { ERROR_REASON, ForbiddenError, ValidationError } from "@/lib/errors"
import { NotFound } from "@/core/http/http-errors"

import { POST } from "../client/[id]/document/route"
import { DELETE } from "../client/[id]/document/[documentId]/route"
import { GET } from "../client/[id]/documents/route"

vi.mock("@/features/client-documents/services", () => ({
  ClientDocumentsServicesImpl: {
    collections: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
}))

const documents = vi.mocked(ClientDocumentsServicesImpl)

const request = (
  path: string,
  init?: ConstructorParameters<typeof NextRequest>[1]
) => new NextRequest(`http://localhost/api/v1/${path}`, init)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("GET /client/[id]/documents", () => {
  test("passe l'id et la query string (en texte) au service et rend la page", async () => {
    documents.collections.mockResolvedValue({
      items: [],
      total: 0,
      page: 2,
      pageSize: 5,
      pageCount: 0,
    })

    const response = await GET(
      request("client/client-id/documents?page=2&pageSize=5&search=mandat"),
      { params: Promise.resolve({ id: "client-id" }) }
    )

    expect(documents.collections).toHaveBeenCalledWith("client-id", {
      page: "2",
      pageSize: "5",
      search: "mandat",
    })
    expect(response.status).toBe(200)
  })

  test("sans permission : 403 et sa reason", async () => {
    documents.collections.mockRejectedValue(new ForbiddenError("Accès refusé."))
    const response = await GET(request("client/client-id/documents"), {
      params: Promise.resolve({ id: "client-id" }),
    })
    expect(response.status).toBe(403)
    expect((await response.json()).reason).toBe(ERROR_REASON.forbidden)
  })
})

describe("POST /client/[id]/document", () => {
  test("lit le multipart (fichier, titre, description) et répond 201", async () => {
    documents.create.mockResolvedValue({ id: "doc-id" } as never)
    const body = new FormData()
    body.append(
      "file",
      new File([new Uint8Array(4)], "a.pdf", { type: "application/pdf" })
    )
    body.append("title", "Mandat")
    body.append("description", "Signé")

    const response = await POST(
      request("client/client-id/document", { method: "POST", body }),
      { params: Promise.resolve({ id: "client-id" }) }
    )

    expect(response.status).toBe(201)
    const [clientId, dto] = documents.create.mock.calls[0]
    expect(clientId).toBe("client-id")
    expect(dto).toMatchObject({ title: "Mandat", description: "Signé" })
    expect(dto.file).toBeInstanceOf(File)
  })

  test("un corps qui n'est pas un formulaire : 400", async () => {
    const response = await POST(
      request("client/client-id/document", {
        method: "POST",
        body: "pas un formulaire",
      }),
      { params: Promise.resolve({ id: "client-id" }) }
    )
    expect(response.status).toBe(400)
    expect(documents.create).not.toHaveBeenCalled()
  })

  test("un fichier refusé par le service : 400", async () => {
    documents.create.mockRejectedValue(
      new ValidationError(z.string().safeParse(1).error!)
    )
    const body = new FormData()
    body.append("title", "x")
    const response = await POST(
      request("client/client-id/document", { method: "POST", body }),
      { params: Promise.resolve({ id: "client-id" }) }
    )
    expect(response.status).toBe(400)
  })
})

describe("DELETE /client/[id]/document/[documentId]", () => {
  test("204 sans corps", async () => {
    documents.delete.mockResolvedValue()
    const response = await DELETE(
      request("client/client-id/document/doc-id", { method: "DELETE" }),
      { params: Promise.resolve({ id: "client-id", documentId: "doc-id" }) }
    )
    expect(documents.delete).toHaveBeenCalledWith("client-id", "doc-id")
    expect(response.status).toBe(204)
    expect(await response.text()).toBe("")
  })

  test("document inconnu : 404", async () => {
    documents.delete.mockRejectedValue(new NotFound("Document introuvable."))
    const response = await DELETE(
      request("client/client-id/document/nope", { method: "DELETE" }),
      { params: Promise.resolve({ id: "client-id", documentId: "nope" }) }
    )
    expect(response.status).toBe(404)
  })
})
