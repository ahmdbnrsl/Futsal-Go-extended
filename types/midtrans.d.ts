// Type declarations for the Midtrans Snap.js script, loaded globally via
// <Script src="https://app.(sandbox.)midtrans.com/snap/snap.js">
interface SnapPayOptions {
  onSuccess?: (result: unknown) => void
  onPending?: (result: unknown) => void
  onError?: (result: unknown) => void
  onClose?: () => void
}

interface Window {
  snap?: {
    pay: (token: string, options?: SnapPayOptions) => void
  }
}
