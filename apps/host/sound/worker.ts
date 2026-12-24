import { type Id, render } from './render'

// The recording studio next door: it never holds up a frame.
const studio = self as unknown as {
  onmessage: (e: MessageEvent<{ id: Id; rate: number }>) => void
  postMessage: (message: unknown, transfer: Transferable[]) => void
}
studio.onmessage = ({ data }) => {
  const { channels, rate } = render(data.id, data.rate)
  studio.postMessage(
    { id: data.id, rate, channels },
    channels.map((c) => c.buffer),
  )
}
