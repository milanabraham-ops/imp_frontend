// +/-25% randomness around a base polling interval. Many browser tabs/users polling the same
// endpoint on an identical fixed cadence (setInterval with no spread) is the exact request pattern
// that once got Vercel's edge (Cloudflare) to start serving a bot challenge on /api/* for everyone
// instead of proxying to the backend, see useBackendStatus.js for the full incident. Jittering
// every poll interval spreads simultaneous clients out instead of letting them all land in lockstep.
export function jitterMs(baseMs, spread = 0.25) {
  return baseMs * (1 - spread + Math.random() * 2 * spread)
}
