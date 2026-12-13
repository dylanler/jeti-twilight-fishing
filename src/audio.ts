// The entire soundscape is synthesized locally after a user gesture.
export class CoastSound {
  private ctx?: AudioContext
  private master!: GainNode
  private noise!: AudioBuffer
  private nextCricket = 0
  private nextBell = 0
  private nextTick = 0
  private nextWave = 0
  private nextCall = 0
  private pan = 0
  enabled = true
  volume = 0.58

  start() {
    if (!this.enabled || !window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      const limiter = c.createDynamicsCompressor()
      limiter.threshold.value = -12
      limiter.ratio.value = 5
      this.master.connect(limiter).connect(c.destination)
      this.master.gain.value = this.volume
      this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const sea = c.createBufferSource(),
        low = c.createBiquadFilter()
      sea.buffer = this.noise
      sea.loop = true
      low.frequency.value = 410
      low.Q.value = -2
      const level = c.createGain()
      level.gain.value = 0.195
      sea.connect(low).connect(level).connect(this.master)
      sea.start()
      const lfo = c.createOscillator(),
        amp = c.createGain()
      lfo.frequency.value = 0.136
      amp.gain.value = 0.073
      lfo.connect(amp).connect(level.gain)
      lfo.start()
      this.nextBell = c.currentTime + 1.3
      this.nextCall = c.currentTime + 4.5
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }
  mix() {
    if (this.ctx)
      this.master.gain.setTargetAtTime(
        this.enabled && !document.hidden ? this.volume : 0,
        this.ctx.currentTime,
        0.06,
      )
  }
  aim(value:number) {
    this.pan=value*.86
  }
  private stereo(value:number) {
    if (!value || !this.ctx?.createStereoPanner) return this.master
    const panner = this.ctx.createStereoPanner()
    panner.pan.value=value
    panner.connect(this.master)
    return panner
  }
  private note(freq: number, duration: number, gain: number, delay = 0, ratio = 1, pan=0) {
    const c = this.ctx!
    const source = c.createOscillator(),
      env = c.createGain()
    const t = c.currentTime + delay
    source.frequency.setValueAtTime(freq, t)
    source.frequency.exponentialRampToValueAtTime(freq * ratio, t + duration)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(gain, t + 0.006)
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    source.connect(env).connect(this.stereo(pan))
    source.start(t)
    source.stop(t + duration)
  }
  private rustle(freq: number, length: number, volume: number, attack: number, ratio = 1, pan=0) {
    const c = this.ctx!,
      t = c.currentTime
    const source = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      env = c.createGain()
    source.buffer = this.noise
    filter.type = 'bandpass'
    filter.Q.value = 0.84
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(freq * ratio, t + length)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(volume, t + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, t + length)
    source.connect(filter).connect(env).connect(this.stereo(pan))
    source.start(t, Math.random() * Math.max(0.01, 4 - length))
    source.stop(t + length)
  }
  tick(night: number, winding: boolean, power: number) {
    if (!this.enabled || !this.ctx || document.hidden) return
    const t = this.ctx.currentTime
    if (t >= this.nextWave) {
      this.rustle(350 + Math.random() * 300, 2.93, 0.113, 0.76, 2.2, Math.sin(t*.69)*.78)
      this.rustle(1450, 1.62, .041, .21, .42, -Math.sin(t*.69)*.82)
      this.nextWave = t + 1.6 + Math.random() * 1.98
    }
    if(t>=this.nextCall){
      // Two short, descending whistles carry across the water at dusk.
      const pan = Math.sin(t*.31)*.83
      const pitch = 1530+Math.random()*220
      if (!night) {
        this.note(pitch,.32,.018,0,.72,pan)
        this.note(pitch*1.14,.43,.013,.34,.67,pan*.79)
        this.note(pitch*1.14,.49,.003,.53,.67,-pan)
      }
      this.nextCall=t+9+Math.random()*16
    }
    if (t >= this.nextCricket) {
      const hz = 3600 + Math.random() * 960
      for (let i = 0; i < 5; i++) this.note(hz, 0.057, 0.005 + night * 0.003, 0.066 * i, 1.065)
      this.nextCricket = t + 0.63 + Math.random() * (2.1 - night)
    }
    if (t >= this.nextBell) {
      const pitches = [392, 523.25, 587.33, 784, 880]
      for (let j = 0; j < 3; j++) {
        const pitch = pitches[Math.floor(Math.random() * 5)],
          delay = j * (0.143 + Math.random() * 0.19)
        this.note(pitch, 0.99, 0.034, delay)
        this.note(pitch * 2.775, 0.435, 0.014, delay)
      }
      this.nextBell = t + 7 + Math.random() * 12
    }
    if (t >= this.nextTick && (power > 0 || winding)) {
      const v = winding ? 0.121 : 0.046
      this.note(winding ? 935 : 293.6 * (1 + power), 0.119, v, 0, 0.43)
      this.rustle(3200, 0.087, v, 0.008)
      this.nextTick = t + (winding ? 0.068 : 0.119 - power * 0.063)
    }
  }
  play(effect: 'cast' | 'splash' | 'bite' | 'hook' | 'catch' | 'tap' | 'lost') {
    if (!this.enabled || !this.ctx) return
    switch (effect) {
      case 'cast':
        this.rustle(186, 0.78, 0.46, 0.103, 13, this.pan)
        this.note(108,.236,.058,0,.53)
        break
      case 'splash':
        this.rustle(1564, 1.18, 0.38, 0.045, 0.22, this.pan)
        this.note(151,.176,.136,0,.42,this.pan)
        for (let j = 0; j < 7; j++)
          this.note(220 + Math.random() * 550, 0.16, 0.067, Math.random() * 0.234, 1.63, this.pan)
        break
      case 'bite':
        this.note(740, 0.291, 0.134)
        this.note(1175, 0.588, 0.119, 0.119)
        break
      case 'hook':
        this.rustle(733, 0.29, 0.28, 0.011, 3.6)
        break
      case 'catch':
        ;[392, 493.88, 587.33, 784, 987.77].forEach((v, i) => this.note(v, 1.28, 0.12, i * 0.092))
        break
      case 'tap':
        this.note(705, 0.147, 0.06, 0, 0.58)
        break
      case 'lost':
        this.note(392, 0.69, 0.098, 0, 0.514)
        break
    }
  }
}
