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

import { CLIENT } from "@/constants/client"
import { BadRequest, InternalError } from "@/core/http/http-errors"
import { toast } from "@/lib/toaster"

import { useClientMutation } from "../hooks/use-client-mutation"
import {
  createClientApi,
  declareClientsDeathApi,
  removeClientApi,
  removeClientsApi,
  updateClientApi,
} from "../services/clients.api"
import { CLIENTS } from "../services/clients.queries"

vi.mock("../services/clients.api", () => ({
  createClientApi: vi.fn(),
  updateClientApi: vi.fn(),
  removeClientApi: vi.fn(),
  removeClientsApi: vi.fn(),
  declareClientsDeathApi: vi.fn(),
}))
vi.mock("@/lib/toaster", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

const api = {
  create: vi.mocked(createClientApi),
  update: vi.mocked(updateClientApi),
  remove: vi.mocked(removeClientApi),
  removeMany: vi.mocked(removeClientsApi),
  declareDeath: vi.mocked(declareClientsDeathApi),
}

let queryClient: QueryClient
let invalidate: MockInstance<QueryClient["invalidateQueries"]>
let forget: MockInstance<QueryClient["removeQueries"]>

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)

const setup = () => renderHook(() => useClientMutation(), { wrapper }).result

const newClient = {
  firstName: "Weston",
  lastName: "Dominic",
  gender: "male" as const,
}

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

    await act(() => result.current.create.mutateAsync(newClient))

    expect(api.create.mock.calls[0][0]).toEqual(newClient)
    expect(invalidatedKeys()).toEqual([CLIENTS.collection])
    expect(toast.success).toHaveBeenCalledWith({ title: CLIENT.success.create })
  })

  test("un refus (4xx) : toast d'erreur avec le message, rien n'est rechargé", async () => {
    api.create.mockRejectedValue(new BadRequest("Saisissez le prénom."))
    const result = setup()

    await act(() =>
      result.current.create.mutateAsync(newClient).catch(() => {})
    )

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: CLIENT.error.create,
      description: "Saisissez le prénom.",
    })
    expect(toast.success).not.toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
  })

  test("une panne serveur (5xx) : message générique, aucun détail technique", async () => {
    api.create.mockRejectedValue(new InternalError("ECONNREFUSED 127.0.0.1"))
    const result = setup()

    await act(() =>
      result.current.create.mutateAsync(newClient).catch(() => {})
    )

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: CLIENT.error.create,
      description: undefined,
    })
  })
})

describe("update", () => {
  test("recharge la liste et la fiche du client modifié seulement", async () => {
    api.update.mockResolvedValue({} as never)
    const result = setup()

    await act(() =>
      result.current.update.mutateAsync({ id: "client-id", isDead: true })
    )

    expect(api.update.mock.calls[0][0]).toEqual({
      id: "client-id",
      isDead: true,
    })
    expect(invalidatedKeys()).toEqual([
      CLIENTS.collection,
      CLIENTS.detail("client-id"),
    ])
    expect(toast.success).toHaveBeenCalledWith({ title: CLIENT.success.update })
  })
})

describe("remove", () => {
  test("appelle l'API avec l'id, recharge la liste et oublie la fiche", async () => {
    api.remove.mockResolvedValue(undefined)
    const result = setup()

    await act(() => result.current.remove.mutateAsync("client-id"))

    expect(api.remove.mock.calls[0][0]).toBe("client-id")
    expect(api.removeMany).not.toHaveBeenCalled()
    expect(invalidatedKeys()).toEqual([CLIENTS.collection])
    expect(forgottenKeys()).toEqual([CLIENTS.detail("client-id")])
    expect(toast.success).toHaveBeenCalledWith({ title: CLIENT.success.delete })
  })

  test("un échec : toast d'erreur avec le message, la fiche n'est pas oubliée", async () => {
    api.remove.mockRejectedValue(new BadRequest("Interdit."))
    const result = setup()

    await act(() =>
      result.current.remove.mutateAsync("client-id").catch(() => {})
    )

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: CLIENT.error.delete,
      description: "Interdit.",
    })
    expect(forget).not.toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe("removeMany", () => {
  const reason = "Client introuvable."

  test("tout supprimé : recharge la liste, oublie chaque fiche, toast de réussite", async () => {
    api.removeMany.mockResolvedValue({ success: ["a", "b"], fail: [] })
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync(["a", "b"]))

    expect(api.removeMany.mock.calls[0][0]).toEqual(["a", "b"])
    expect(api.remove).not.toHaveBeenCalled()
    expect(invalidatedKeys()).toEqual([CLIENTS.collection])
    expect(forgottenKeys()).toEqual([CLIENTS.detail("a"), CLIENTS.detail("b")])
    expect(toast.success).toHaveBeenCalledWith({
      title: CLIENT.success.deleteMany,
    })
    expect(toast.warning).not.toHaveBeenCalled()
  })

  test("échec partiel : seules les fiches supprimées sont oubliées, toast d'avertissement avec la raison", async () => {
    api.removeMany.mockResolvedValue({
      success: ["a"],
      fail: [
        { id: "b", reason },
        { id: "c", reason },
      ],
    })
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync(["a", "b", "c"]))

    // La liste se recharge quand même : une partie a bien été supprimée.
    expect(invalidatedKeys()).toEqual([CLIENTS.collection])
    expect(forgottenKeys()).toEqual([CLIENTS.detail("a")])
    expect(toast.warning).toHaveBeenCalledWith({
      title: CLIENT.partial.deleteMany,
      // Une raison commune ne s'écrit qu'une fois.
      description: reason,
    })
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  test("rien supprimé : toast d'erreur avec les raisons, aucune fiche oubliée", async () => {
    api.removeMany.mockResolvedValue({
      success: [],
      fail: [
        { id: "a", reason },
        { id: "b", reason: "Client lié à une vente." },
      ],
    })
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync(["a", "b"]))

    expect(forget).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith({
      title: CLIENT.error.deleteMany,
      description: `${reason} Client lié à une vente.`,
    })
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("une demande refusée (permission) : toast d'erreur, rien n'est rechargé", async () => {
    api.removeMany.mockRejectedValue(
      new BadRequest("Sélectionnez au moins un client.")
    )
    const result = setup()

    await act(() => result.current.removeMany.mutateAsync([]).catch(() => {}))

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: CLIENT.error.deleteMany,
      description: "Sélectionnez au moins un client.",
    })
    expect(invalidate).not.toHaveBeenCalled()
  })
})

describe("declareDeath", () => {
  const reason = "Client introuvable."

  test("tout réussi : recharge la liste et les fiches modifiées, toast « Décès déclaré. »", async () => {
    api.declareDeath.mockResolvedValue({ success: ["a", "b"], fail: [] })
    const result = setup()

    await act(() =>
      result.current.declareDeath.mutateAsync({ ids: ["a", "b"], isDead: true })
    )

    expect(api.declareDeath.mock.calls[0][0]).toEqual({
      ids: ["a", "b"],
      isDead: true,
    })
    expect(invalidatedKeys()).toEqual([
      CLIENTS.collection,
      CLIENTS.detail("a"),
      CLIENTS.detail("b"),
    ])
    // Le client modifié existe toujours : ses fiches sont rechargées, pas oubliées.
    expect(forget).not.toHaveBeenCalled()
    expect(toast.success).toHaveBeenCalledWith({
      title: CLIENT.success.declareDeath,
    })
  })

  test("retirer le décès : toast « Décès retiré. »", async () => {
    api.declareDeath.mockResolvedValue({ success: ["a"], fail: [] })
    const result = setup()

    await act(() =>
      result.current.declareDeath.mutateAsync({ ids: ["a"], isDead: false })
    )

    expect(toast.success).toHaveBeenCalledWith({
      title: CLIENT.success.declareAlive,
    })
  })

  test("échec partiel : seules les fiches modifiées sont rechargées, toast d'avertissement avec la raison", async () => {
    api.declareDeath.mockResolvedValue({
      success: ["a"],
      fail: [
        { id: "b", reason },
        { id: "c", reason },
      ],
    })
    const result = setup()

    await act(() =>
      result.current.declareDeath.mutateAsync({
        ids: ["a", "b", "c"],
        isDead: true,
      })
    )

    expect(invalidatedKeys()).toEqual([CLIENTS.collection, CLIENTS.detail("a")])
    expect(toast.warning).toHaveBeenCalledWith({
      title: CLIENT.partial.declareDeath,
      description: reason,
    })
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  test("rien de modifié : toast d'erreur avec les raisons, aucune fiche rechargée", async () => {
    api.declareDeath.mockResolvedValue({
      success: [],
      fail: [{ id: "a", reason }],
    })
    const result = setup()

    await act(() =>
      result.current.declareDeath.mutateAsync({ ids: ["a"], isDead: true })
    )

    // La liste se recharge toujours ; aucune fiche n'a changé.
    expect(invalidatedKeys()).toEqual([CLIENTS.collection])
    expect(toast.error).toHaveBeenCalledWith({
      title: CLIENT.error.declareDeath,
      description: reason,
    })
    expect(toast.success).not.toHaveBeenCalled()
  })

  test("une demande refusée (permission) : toast d'erreur, rien n'est rechargé", async () => {
    api.declareDeath.mockRejectedValue(
      new BadRequest("Sélectionnez au moins un client.")
    )
    const result = setup()

    await act(() =>
      result.current.declareDeath
        .mutateAsync({ ids: [], isDead: true })
        .catch(() => {})
    )

    await waitFor(() => expect(toast.error).toHaveBeenCalled())
    expect(toast.error).toHaveBeenCalledWith({
      title: CLIENT.error.declareDeath,
      description: "Sélectionnez au moins un client.",
    })
    expect(invalidate).not.toHaveBeenCalled()
  })
})
