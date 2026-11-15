/**
 * Lets the tabs of one browser tell each other that documents were saved, so none of them keeps working
 * from — and later writes back — a stale list. (IndexedDB has no change events of its own.)
 */

export interface TabChannel {
  /** Tell the other tabs something was saved. */
  notify: () => void
  close: () => void
}

const NAME = 'cvify-documents'

export function openTabChannel(onOtherTabSaved: () => void): TabChannel {
  if (typeof BroadcastChannel === 'undefined') return { notify: () => {}, close: () => {} }
  const channel = new BroadcastChannel(NAME)
  // A channel never delivers to the object that posted, so this only fires for other tabs.
  channel.onmessage = onOtherTabSaved
  return { notify: () => channel.postMessage('saved'), close: () => channel.close() }
}
