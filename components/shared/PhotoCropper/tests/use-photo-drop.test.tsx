import { render, waitFor } from "@testing-library/react"
import { useLayoutEffect } from "react"
import { expect, test, vi } from "vitest"

import { usePhotoDrop } from "../hooks/use-photo-drop"

const image = () => new File(["x"], "portrait.png", { type: "image/png" })

// Un fichier peut arriver dès que la zone est à l'écran, avant que les effets ordinaires (`useEffect`) aient tourné :
// l'écouteur d'Uppy doit déjà être branché, sinon le fichier est perdu sans un mot. Le `useLayoutEffect` d'ici passe
// juste après ceux du hook, et avant tout `useEffect`.
test("un fichier arrivé dès l'affichage de la zone n'est pas perdu", async () => {
  const onFile = vi.fn()
  function Harness() {
    const { addFiles } = usePhotoDrop({ accept: ["image/png"], onFile })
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
