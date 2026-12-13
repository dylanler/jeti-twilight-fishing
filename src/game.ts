import { MathUtils, Vector3 } from 'three'
import { CoastSound } from './audio'
import { Catch, Logbook, nextCatch } from './catches'

type Stage =
  | 'ready'
  | 'charging'
  | 'flight'
  | 'waiting'
  | 'strike'
  | 'reeling'
  | 'escaped'
  | 'retrieve'
  | 'landed'
export const now = () => performance.now() * 0.001
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('jeti.' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem('jeti.' + key, JSON.stringify(value))
  } catch {
    /* Private browsing still supports this session. */
  }
}
export class Fishing {
  log = read<Logbook>('journal', {})
  sound = new CoastSound()
  period = 0
  camera = 0
  autoTime = read('cycle', false)
  sway = read('sway', true)
  stage: Stage = 'ready'
  elapsed = 0
  held = false
  power = 0
  aim = 0
  distance = 0
  progress = 0
  tension = 0
  pull = 0
  cast = 0
  flight = 0
  bend = 0
  spool = 0
  pause = false
  position = new Vector3()
  impact = 10
  dip = 0
  popup: (fish: Catch) => void = () => {}
  refresh: () => void = () => {}
  private delay = 0
  private start = 0
  private pullAtRelease = 0
  private slack = 0
  private after = 0
  private nextPeriod = 0
  constructor() {
    this.sound.enabled = read('sound', true)
    this.sound.volume = read('volume', 0.58)
  }
  setPeriod(p: number) {
    this.period = p
    this.nextPeriod = 0
    this.refresh()
  }
  private switch(stage: Stage) {
    this.stage = stage
    this.elapsed = 0
    this.refresh()
  }
  press(aim = 0) {
    if (this.pause || this.held) return
    this.sound.start()
    switch (this.stage) {
      case 'ready':
        this.held = true
        this.aim = aim
        this.sound.aim(aim)
        this.start = now()
        this.switch('charging')
        break
      case 'strike':
        this.held = true
        this.progress = 0
        this.tension = 0
        this.slack = 0
        this.dip = 0
        this.sound.play('hook')
        this.impact = 0
        this.switch('reeling')
        break
      case 'reeling':
        this.held = true
        this.slack = 0
        this.refresh()
        break
    }
  }
  private charge() {
    const phase = Math.max(0, now() - this.start)
    this.power =
      0.08 + 0.92 * Math.abs(Math.sin(Math.min(phase, 1.44) * 1.091 + Math.max(0, phase - 1.69) * 1.091))
  }
  release(cancel = false) {
    if (!this.held) return
    this.held = false
    if (this.stage === 'charging') {
      if (cancel) {
        this.reset()
        return
      }
      this.charge()
      this.pullAtRelease = this.pull
      this.distance = 7 + 17 * this.power
      this.delay = 3.1 + Math.random() * 3.6
      this.switch('flight')
      this.sound.play('cast')
    } else this.refresh()
  }
  retrieve() {
    if (this.stage === 'waiting' || this.stage === 'strike' || this.stage === 'reeling') {
      this.held = false
      this.sound.play('hook')
      this.switch('retrieve')
    }
  }
  reset() {
    this.held = false
    this.flight = this.dip = this.cast = this.bend = this.aim = this.power = this.pull = this.progress = 0
    this.impact = 10
    this.switch('ready')
  }
  update(dt: number, t: number) {
    this.sound.tick(
      this.period === 1 || this.period === 2 ? 1 : 0,
      this.held && this.stage === 'reeling',
      this.stage === 'charging' ? this.power : 0,
    )
    if (this.pause) return
    const s = this.stage
    this.elapsed += dt
    const e = this.elapsed
    this.impact += dt
    if (this.autoTime && (this.nextPeriod += dt) > 105) this.setPeriod((this.period + 1) % 4)
    this.dip = 0
    if (s === 'charging') {
      this.charge()
      this.pull = MathUtils.damp(this.pull, this.power, 9, dt)
    }
    if (s === 'flight') {
      const f = clamp(e / (0.63 + this.power * 0.43))
      this.flight = f
      this.cast = Math.sin(Math.min(1, f * 1.8) * Math.PI) * 0.79 + f * 0.26
      this.pull = Math.max(0, this.pullAtRelease * (1 - f * 4.84))
      this.position.set(
        this.aim * (4 + this.distance * 0.19),
        0.088 + 3.01 * Math.sin(Math.PI * f),
        -this.distance,
      )
      if (f >= 1) {
        this.impact = 0
        this.sound.play('splash')
        this.switch('waiting')
      }
    }
    if (s === 'waiting') {
      const a = e - this.delay
      this.dip =
        Math.max(0, 1 - Math.abs(a + 0.91) * 4) * 0.127 + Math.max(0, 1 - Math.abs(a + 0.498) * 6) * 0.176
      if (a >= 0) {
        this.impact = 0
        this.sound.play('bite')
        this.switch('strike')
      }
    }
    if (s === 'strike') {
      this.dip = 0.167 + 0.107 * Math.sin(e * 13)
      if (e > 3.9) {
        this.sound.play('lost')
        this.switch('escaped')
      }
    }
    if (s === 'reeling') {
      this.bend = MathUtils.damp(this.bend, this.held ? 0.96 : 0.38, 9, dt)
      if (this.held) {
        this.progress += dt / (2.32 + this.power * 0.96)
        this.spool += dt * 15
        this.tension += dt * (0.245 + this.power * 0.105 + 0.083 * Math.sin(4 * e))
        if (this.impact > 0.8) {
          this.impact = 0
          this.sound.play('splash')
        }
      } else {
        this.slack += dt
        this.tension = Math.max(0, this.tension - dt * 0.88)
        this.progress = Math.max(0, this.progress - dt * 0.028)
      }
      if (this.slack > 8 || this.tension > 1.04) {
        this.held = false
        this.sound.play('lost')
        this.switch('escaped')
      } else if (this.progress >= 1) {
        this.held = false
        this.sound.play('catch')
        const fish = nextCatch(this.log, this.period, this.power)
        save('journal', this.log)
        this.switch('landed')
        this.popup(fish)
      }
    }
    if (s === 'waiting' || s === 'strike' || s === 'reeling') {
      const lateral = Math.sin(e * 3.4) * this.bend
      this.position.set(
        this.aim * (4 + this.distance * 0.19) * (1 - this.progress) + 0.08 * Math.sin(t * 0.76) + lateral,
        0.047 + 0.025 * Math.sin(t * 3.87) - this.dip - 0.061 * this.bend,
        -MathUtils.lerp(this.distance, 1.96, this.progress),
      )
    }
    if (s === 'retrieve' || s === 'escaped') {
      this.after = s === 'escaped' ? 1.39 : 0
      this.flight = 1 - clamp((e - this.after) * 2.1)
      this.cast = this.flight * 0.26
      if (this.flight <= 0) this.reset()
    }
  }
}
