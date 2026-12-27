/**
 * A direct line between a phone and the TV. Everything a phone says takes the
 * way through the server, which can be far away even if everyone sits in one
 * room, and there a lost packet holds up all that follow. So both also try to
 * reach each other over the home network. What goes this way may get lost, so
 * it is only for what is soon out of date: the thumbs of a driver and pictures
 * of the race. The server stays the way for everything else, and for all of it
 * where no direct line comes about.
 *
 * No outside service helps to find the way. Between two homes it is thus rare.
 */
export type Signal = { t: 'direct'; gen: string; id: number; sdp: string }

/** How long to look for this device's own addresses. */
const GATHER = 1500
/** A line that is this full is not a fast one. */
const FULL = 32 * 1024
/** Nobody has more to say at once. */
const LONGEST = 64 * 1024

export const canLink = () => typeof RTCPeerConnection === 'function'

/** Waits until all addresses are known, and gives the text with all of them. */
async function described(pc: RTCPeerConnection) {
  if (pc.iceGatheringState !== 'complete')
    await new Promise<void>((done) => {
      const timer = setTimeout(done, GATHER)
      pc.addEventListener('icegatheringstatechange', () => {
        if (pc.iceGatheringState !== 'complete') return
        clearTimeout(timer)
        done()
      })
    })
  return pc.localDescription?.sdp ?? ''
}

export class Line {
  private pc = new RTCPeerConnection()
  private channel?: RTCDataChannel
  private over = false
  /** When the other end was last heard. */
  private heard = -Infinity

  constructor(
    readonly gen: string,
    readonly id: number,
    private hear: (data: unknown) => void,
  ) {
    this.pc.ondatachannel = (e) => this.use(e.channel)
    this.pc.onconnectionstatechange = () => {
      if (this.pc.connectionState === 'failed') this.close()
    }
  }

  private use(channel: RTCDataChannel) {
    this.channel = channel
    channel.onmessage = ({ data }) => {
      if (this.over || typeof data !== 'string' || data.length > LONGEST) return
      let said: unknown
      try {
        said = JSON.parse(data)
      } catch {
        return
      }
      this.heard = performance.now()
      this.hear(said)
    }
  }

  private signal(sdp: string): Signal {
    return { t: 'direct', gen: this.gen, id: this.id, sdp }
  }

  /** The TV asks first. */
  async offer() {
    this.use(
      this.pc.createDataChannel('kart', { ordered: false, maxRetransmits: 0 }),
    )
    await this.pc.setLocalDescription(await this.pc.createOffer())
    return this.signal(await described(this.pc))
  }

  /** The phone answers. */
  async answer(sdp: string) {
    await this.pc.setRemoteDescription({ type: 'offer', sdp })
    await this.pc.setLocalDescription(await this.pc.createAnswer())
    return this.signal(await described(this.pc))
  }

  async accept(sdp: string) {
    if (this.pc.signalingState !== 'have-local-offer') return
    await this.pc.setRemoteDescription({ type: 'answer', sdp })
  }

  get open() {
    return (
      !this.over &&
      this.channel?.readyState === 'open' &&
      this.pc.connectionState === 'connected'
    )
  }

  /** A phone that has left the home network is silent long before it is gone. */
  get lively() {
    return this.open && performance.now() - this.heard < 400
  }

  /** False if it has to go through the server. */
  send(data: unknown) {
    if (!this.open || this.channel!.bufferedAmount > FULL) return false
    try {
      this.channel!.send(JSON.stringify(data))
      return true
    } catch {
      return false
    }
  }

  close() {
    this.over = true
    this.channel?.close()
    this.pc.close()
  }
}
