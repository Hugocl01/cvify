/** Whether the current browser is running on macOS/iOS — only meaningful client-side. */
export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false
  const platform = navigator.platform ?? navigator.userAgent
  return /Mac|iPhone|iPad|iPod/i.test(platform)
}
