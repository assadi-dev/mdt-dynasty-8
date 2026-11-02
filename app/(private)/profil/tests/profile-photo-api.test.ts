// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { Forbidden } from "@/core/http/http-errors"
import { S3_STORAGE_PREFIXES } from "@/core/storage"

import {
  updateProfilePhotoApi,
  uploadProfilePhotoApi,
} from "../services/profile-photo.api"

const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

const employee = {
  id: "employee-1",
  firstName: "Dominic",
  lastName: "Weston",
  gender: "male",
  birthDate: "",
  phone: "",
  iban: "",
  sectors: [],
  photoId: "media-2",
  photoUrl: null,
  account: null,
  createdAt: "2026-10-01T10:00:00.000Z",
  updatedAt: "2026-10-02T10:00:00.000Z",
}

describe("uploadProfilePhotoApi", () => {
  test("envoie la photo dans le dossier des employés : photos/employees", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        success: [
          {
            id: "media-2",
            key: "photos/employees/1760875200000.jpg",
            originalName: "profil.jpg",
            size: 4,
            contentType: "image/jpeg",
            extension: "jpg",
          },
        ],
        fail: [],
      })
    )
    const file = new File(["jpeg"], "profil.jpg", { type: "image/jpeg" })

    expect(await uploadProfilePhotoApi(file)).toEqual({ id: "media-2" })

    expect(S3_STORAGE_PREFIXES.employeesPictures).toBe("photos/employees")
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/upload/pictures?prefix=photos/employees")
    expect(init.method).toBe("POST")
    expect((init.body as FormData).get("file")).toBe(file)
  })
})

describe("updateProfilePhotoApi", () => {
  test("PATCH sur la route de la photo de l'employé, l'id dans l'URL, `photoId` dans le corps", async () => {
    fetchMock.mockResolvedValue(jsonResponse(employee))

    const result = await updateProfilePhotoApi("employee-1", {
      photoId: "media-2",
    })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("/api/v1/employee/employee-1/photo")
    expect(init.method).toBe("PATCH")
    expect(JSON.parse(init.body)).toEqual({ photoId: "media-2" })
    expect(result.photoId).toBe("media-2")
    expect(result.createdAt).toBeInstanceOf(Date)
  })

  test("`photoId: null` retire la photo", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ...employee, photoId: null }))
    await updateProfilePhotoApi("employee-1", { photoId: null })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      photoId: null,
    })
  })

  test("l'id est encodé dans l'URL", async () => {
    fetchMock.mockResolvedValue(jsonResponse(employee))
    await updateProfilePhotoApi("a/b", { photoId: null })
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/employee/a%2Fb/photo")
  })

  test("un refus (403) lève l'erreur typée de l'API avec son message", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          message:
            "Seul l'employé concerné ou un Admin peut changer cette photo.",
          reason: "FORBIDDEN",
        },
        403
      )
    )
    const error = await updateProfilePhotoApi("employee-9", {
      photoId: "media-2",
    }).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(Forbidden)
    expect((error as Error).message).toBe(
      "Seul l'employé concerné ou un Admin peut changer cette photo."
    )
  })
})
