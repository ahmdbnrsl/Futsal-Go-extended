// Shared helpers for the Midtrans Snap.js popup integration.

export const SNAP_SRC = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true'
  ? 'https://app.midtrans.com/snap/snap.js'
  : 'https://app.sandbox.midtrans.com/snap/snap.js'

export const SNAP_CLIENT_KEY = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY

/** Wait until the global `window.snap` object becomes available (script loaded). */
export function waitForSnap(timeoutMs = 4000): Promise<boolean> {
  return new Promise(resolve => {
    const start = Date.now()
    const check = () => {
      if (typeof window !== 'undefined' && window.snap) return resolve(true)
      if (Date.now() - start > timeoutMs) return resolve(false)
      setTimeout(check, 100)
    }
    check()
  })
}
