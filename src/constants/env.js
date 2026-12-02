// Dev tools (test-data toggle, delete order, …) exist only outside Vercel production.
// __DEPLOY_ENV__ is replaced at build time, so production bundles drop this code entirely.
export const DEV_TOOLS_ENABLED = __DEPLOY_ENV__ !== "production"
