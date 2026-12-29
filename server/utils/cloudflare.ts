import type { H3Event } from 'h3'

// The Worker's bindings (wrangler.jsonc), typed by hand: only the calls the app makes.
// In `pnpm dev` they come from nitro-cloudflare-dev (the base layer), which runs the same local
// emulation as `wrangler dev` and keeps its state under .wrangler/.

export interface ContentObject {
  body: ReadableStream
  httpEtag: string
  size: number
  writeHttpMetadata(headers: Headers): void
}

export interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>
}

export interface FamilyEnv {
  /** The private bucket: family.json and evidence/**. */
  CONTENT?: { get(key: string): Promise<ContentObject | null> }
  /** The brake on PIN guesses from one address. */
  LIMIT_PIN?: RateLimiter
  /** The brake on PIN guesses from everyone together. */
  LIMIT_PIN_ALL?: RateLimiter
}

export function cloudflareEnv(event: H3Event): FamilyEnv {
  return (event.context.cloudflare as { env?: FamilyEnv } | undefined)?.env ?? {}
}
