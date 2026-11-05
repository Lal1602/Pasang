/**
 * Whether React has hydrated this server-rendered element yet. Zones hydrate
 * in their own Suspense boundaries, so page-wide scripts (motion, stickers)
 * must not write attributes or styles on markup React hasn't claimed: it would
 * report a hydration mismatch. React tags every element it hydrates with an
 * internal `__reactFiber$…` key, which is what this looks for.
 */
export const isHydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber$"));
