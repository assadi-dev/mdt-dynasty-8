import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import type { ReactNode } from "react"
import {
  beforeEach,
  describe,
  expect,
  test,
  vi,
  type MockInstance,
} from "vitest"

import { LINK } from "@/constants/link"
import { BadRequest, InternalError } from "@/core/http/http-errors"
import { toast } from "@/lib/toaster"

import { useLinkMutation } from "../hooks/use-link-mutation"
import {
  createLinkApi,
  removeLinkApi,
  removeLinksApi,
  updateLinkApi,
} from "../services/links.api"
import { LINKS } from "../services/links.queries"

vi.mock("../services/links.api", () => ({
  createLinkApi: vi.fn(),
  updateLinkApi: vi.fn(),
  removeLinkApi: vi.fn(),
  removeLinksApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const api = {
  create: vi.mocked(createLinkApi),
  update: vi.mocked(updateLinkApi),
  remove: vi.mocked(removeLinkApi),
  removeMany: vi.mocked(removeLinksApi),
}

let queryClient: QueryClient
let invalidate: MockInstance<QueryClient["invalidateQueries"]>
let forget: MockInstance<QueryClient["removeQueries"]>

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)

const setup = () => renderHook(() => useLinkMutation(), { wrapper }).result

const newLink = { title: "Règlement", url: "https://flashbackwl.fr/reglement" }

beforeEach(() => {
  vi.resetAllMocks()
  queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  invalidate = vi.spyOn(queryClient, "invalidateQueries")
  forget = vi.spyOn(queryClient, "removeQueries")
})

const invalidatedKeys = () =>
  invalidate.mock.calls.map(([filters]) => filters?.queryKey)
const forgottenKeys = () =>
  forget.mock.calls.map(([filters]) => filters?.queryKey)

describe("create", () => {
  test("appelle l'API, recharge la liste et notifie", async () => {
    api.create.mockResolvedValue({} as never)
    const result = setup()

    await act(() => result.current.create.mutateAsync(newLink))

    expect(api.create.mock.calls[0][0]).toEqual(newLink)
    expect(invalidatedKeys()).toEqual([LINKS.collection])
    expect(toast.success).toHaveBeenCalledWith({ title: LINK.success.create })
  })

  test("un refus (4xx) : toast d'erreur avec le message, rien n'est rechargé", async () => {
    api.create.mockRejectedValue(new BadRequest("Saisissez le titre du lien."))
    const result = setup()

    await act(() => result.current.create.mutateAsync(newLink).catch(() => {}))

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: LINK.error.create,
      description: "Saisissez le titre du lien.",
    })
    expect(toast.success).not.toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
  })

  test("une panne serveur (5xx) : message générique, aucun détail technique", async () => {
    api.create.mockRejectedValue(new InternalError("ECONNREFUSED 127.0.0.1"))
    const result = setup()

    await act(() => result.current.create.mutateAsync(newLink).catch(() => {}))

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: LINK.error.create,
      description: undefined,
    })
  })
})

describe("update", () => {
  test("recharge la liste, la fiche et le statut d'affichage du lien modifié", async () => {
    api.update.mockResolvedValue({} as never)
    const result = setup()

    await act(() =>
      result.current.update.mutateAsync({ id: "link-id", title: "Nouveau" })
    )

    expect(api.update.mock.calls[0][0]).toEqual({
      id: "link-id",
      title: "Nouveau",
    })
    expect(invalidatedKeys()).toEqual([
      LINKS.collection,
      LINKS.detail("link-id"),
      LINKS.frame("link-id"),
    ])
    expect(forget).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({ title: LINK.success.update })
  })
})

describe("remove", () => {
  test("recharge la liste et oublie la fiche et le statut du lien supprimé", async () => {
    api.remove.mockResolvedValue(undefined)
    const result = setup()

    await act(() => result.current.remove.mutateAsync("link-id"))

    expect(api.remove.mock.calls[0][0]).toBe("link-id")
    expect(invalidatedKeys()).toEqual([LINKS.collection])
    expect(forgottenKeys()).toEqual([
      LINKS.detail("link-id"),
      LINKS.frame("link-id"),
    ])
    expect(toast.success).toHaveBeenCalledWith({ title: LINK.success.delete })
  })

  test("un lien déjà supprimé : toast d'erreur, rien n'est oublié", async () => {
    api.remove.mockRejectedValue(new BadRequest("Lien introuvable."))
    const result = setup()

    await act(() =>
      result.current.remove.mutateAsync("link-id").catch(() => {})
    )

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(forget).not.toHaveBeenCalled()
  })
})

describe("removeMany", () => {
  const AGENCY_REASON =
    "Un lien de l'agence ne se supprime pas avec la sélection."

  test("tout réussi : recharge la liste, oublie les fiches, toast de réussite", async () => {
    api.removeMany.mockResolvedValue({ success: ["a", "b"], fail: [] })
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync(["a", "b"]))

    expect(api.removeMany.mock.calls[0][0]).toEqual(["a", "b"])
    expect(invalidatedKeys()).toEqual([LINKS.collection])
    expect(forgottenKeys()).toEqual([
      LINKS.detail("a"),
      LINKS.frame("a"),
      LINKS.detail("b"),
      LINKS.frame("b"),
    ])
    expect(toast.success).toHaveBeenCalledWith({
      title: LINK.success.deleteMany,
    })
  })

  test("rien de supprimé : toast d'erreur avec les raisons, sans doublon ; la liste est tout de même rechargée", async () => {
    api.removeMany.mockResolvedValue({
      success: [],
      fail: [
        { id: "a", reason: AGENCY_REASON },
        { id: "b", reason: AGENCY_REASON },
        { id: "c", reason: "Lien introuvable." },
      ],
    })
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync(["a", "b", "c"]))

    expect(toast.error).toHaveBeenCalledWith({
      title: LINK.error.deleteMany,
      description: `${AGENCY_REASON} Lien introuvable.`,
    })
    expect(toast.success).not.toHaveBeenCalled()
    expect(invalidatedKeys()).toEqual([LINKS.collection])
    expect(forget).not.toHaveBeenCalled()
  })

  test("entre les deux : avertissement, et seules les fiches supprimées sont oubliées", async () => {
    api.removeMany.mockResolvedValue({
      success: ["a"],
      fail: [{ id: "b", reason: AGENCY_REASON }],
    })
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync(["a", "b"]))

    expect(toast.warning).toHaveBeenCalledWith({
      title: LINK.partial.deleteMany,
      description: AGENCY_REASON,
    })
    expect(forgottenKeys()).toEqual([LINKS.detail("a"), LINKS.frame("a")])
  })

  test("une demande refusée (4xx) : toast d'erreur avec le message, rien n'est rechargé", async () => {
    api.removeMany.mockRejectedValue(
      new BadRequest("Sélectionnez au moins un lien.")
    )
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync([]).catch(() => {}))

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: LINK.error.deleteMany,
      description: "Sélectionnez au moins un lien.",
    })
    expect(invalidate).not.toHaveBeenCalled()
  })
})
