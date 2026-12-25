import { createVoyage, type VoyageControls, type VoyageOptions } from './voyage'

/** Runs the scene away from the page's own thread, so building and drawing it never holds up a click. */

type Call = { [K in keyof VoyageControls]: { call: K; args: Parameters<VoyageControls[K]> } }[keyof VoyageControls]
export type ToWorker = { start: OffscreenCanvas; options: VoyageOptions } | Call
export type FromWorker = 'ready' | 'thrown'

const tell = (message: FromWorker) => self.postMessage(message)
let voyage: Promise<VoyageControls | null> = Promise.resolve(null)

self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if ('start' in data) {
    voyage = createVoyage(data.start, data.options, { ready: () => tell('ready'), thrown: () => tell('thrown') })
    return
  }
  // Calls made while the scene is still being built wait their turn.
  void voyage.then((controls) => {
    const run = controls?.[data.call] as ((...args: unknown[]) => void) | undefined
    run?.(...data.args)
  })
}
