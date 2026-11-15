/** Limits of the sync service, shared by the server (which enforces them) and the browser (which warns before reaching them). */

/** Ciphertext cap in base64url characters (~700 KB of encrypted data): a few CVs with photos. */
export const MAX_SYNC_CIPHERTEXT_CHARS = 950_000

/** From this share of the cap on, the browser tells the person they are running out of room. */
export const SYNC_USAGE_WARNING = 0.8
