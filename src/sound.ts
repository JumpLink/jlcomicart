const KEY = 'jlca-sound'
let on = localStorage.getItem(KEY) !== 'off'
let ctx: AudioContext | undefined

export const soundOn = (): boolean => on
export function toggleSound(): void {
  on = !on
  localStorage.setItem(KEY, on ? 'on' : 'off')
}

/** The brass bell over the shop door, two struck partials that ring out. */
export function bell(): void {
  if (!on) return
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const now = ctx.currentTime
    for (const [freq, delay, gain] of [[2093, 0, .1], [2637, .09, .08], [5274, 0, .02]] as const) {
      const osc = ctx.createOscillator()
      const vol = ctx.createGain()
      osc.frequency.value = freq
      vol.gain.setValueAtTime(0, now + delay)
      vol.gain.linearRampToValueAtTime(gain, now + delay + .005)
      vol.gain.exponentialRampToValueAtTime(.0001, now + delay + 1.4)
      osc.connect(vol).connect(ctx.destination)
      osc.start(now + delay)
      osc.stop(now + delay + 1.5)
    }
  } catch (err) {
    console.warn('No sound available', err)
  }
}
