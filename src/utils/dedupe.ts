const inFlight = new Map<string, Promise<unknown>>()

export function dedupeRequest<T>(key: string, request: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key) as Promise<T> | undefined
  if (existing) return existing
  const pending = request().finally(() => inFlight.delete(key))
  inFlight.set(key, pending)
  return pending
}
