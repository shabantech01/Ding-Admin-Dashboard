// Test restaurants — shown with a "Demo" pill on the dashboard; all others are "Live".
// Exact, case-sensitive names ("Slaps Sandos Parkhurst" is a real, live restaurant).
// Temporary: replace with an `isTest` flag from the backend when available.
export const TEST_RESTAURANT_NAMES = new Set([
  "SLAPS Sandos",
  "Tester's Cafe up (M-Kitchen)",
])

export const isTestRestaurant = (name) => TEST_RESTAURANT_NAMES.has(String(name ?? "").trim())