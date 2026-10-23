// Attend `ms` millisecondes. Rend `true` une fois le délai écoulé, `false` si `signal` l'a annulé avant :
// l'appelant sait ainsi s'il doit poursuivre, sans avoir à attraper une erreur. Un signal déjà annulé ne
// fait rien attendre.
export function wait(ms: number, signal?: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve(false)

    function onAbort() {
      clearTimeout(timer)
      resolve(false)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort)
      resolve(true)
    }, ms)
    signal?.addEventListener("abort", onAbort, { once: true })
  })
}
