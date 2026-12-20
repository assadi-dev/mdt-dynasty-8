import { render, waitFor } from "@testing-library/react"
import { useLayoutEffect } from "react"
import { expect, test, vi } from "vitest"

import { usePhotoIntake } from "../hooks/use-photo-intake"

const image = () => new File(["x"], "portrait.png", { type: "image/png" })

// Un fichier peut arriver dès que la zone est à l'écran, avant que les effets ordinaires (`useEffect`) aient tourné :
// l'écouteur d'Uppy doit déjà être branché, sinon le fichier est perdu sans un mot. Le `useLayoutEffect` d'ici passe
// juste après ceux du hook, et avant tout `useEffect`.
test("des photos arrivées dès l'affichage de la zone ne sont pas perdues", async () => {
  const onFile = vi.fn()
  function Harness() {
    vi.stubGlobal(
      "URL",
      Object.assign(URL, { createObjectURL: vi.fn(() => "blob:photo") })
    )
    const { addFiles } = usePhotoIntake({
      accept: ["image/png"],
      maxFileSize: 1024,
      maxFiles: 5,
      knownIds: [],
      onAccept: onFile,
    })
    useLayoutEffect(() => {
      addFiles([image()], "paste")
      // Une seule fois, au montage.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    return null
  }

  render(<Harness />)

  await waitFor(() => expect(onFile).toHaveBeenCalledTimes(1))
})
