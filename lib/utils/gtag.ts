declare global {
  interface Window {
    dataLayer?: object[]
  }
}

// Sends a command to the Google tag (GTM-MBBM5PVQ, loaded in app/layout.tsx), which
// forwards events to GA4. The tag only reads Arguments objects from the dataLayer,
// not arrays, so this has to push `arguments` rather than the rest parameter.
// Commands sent before the tag loads wait in the dataLayer and run once it does.
export function gtag(..._args: unknown[]) {
  window.dataLayer = window.dataLayer || []
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments)
}
