import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'

const AmbientSound = () => {
  const { theme, soundEnabled } = useSelector((state) => state.ui)
  const audioCtxRef = useRef(null)
  const cleanupRef = useRef(() => {})

  useEffect(() => {
    const stopActiveSound = () => {
      cleanupRef.current()
      cleanupRef.current = () => {}
    }

    stopActiveSound()

    if (!soundEnabled) {
      if (audioCtxRef.current?.state === 'running') audioCtxRef.current.suspend()
      return
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return

    const ctx = audioCtxRef.current || new AudioContext()
    audioCtxRef.current = ctx
    if (ctx.state === 'suspended') ctx.resume()

    cleanupRef.current = theme === 'light' ? startBirds(ctx) : startWaves(ctx)

    return stopActiveSound
  }, [theme, soundEnabled])

  return null
}

const startWaves = (ctx) => {
  let lastOut = 0
  const bufferSize = ctx.sampleRate * 2
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const output = noiseBuffer.getChannelData(0)

  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1
    output[i] = (lastOut + 0.02 * white) / 1.02
    lastOut = output[i]
    output[i] *= 3.5
  }

  const noiseSource = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gainNode = ctx.createGain()
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()

  noiseSource.buffer = noiseBuffer
  noiseSource.loop = true
  filter.type = 'lowpass'
  filter.frequency.value = 1000
  gainNode.gain.value = 0.28
  lfo.type = 'sine'
  lfo.frequency.value = 0.15
  lfoGain.gain.value = 800

  lfo.connect(lfoGain)
  lfoGain.connect(filter.frequency)
  noiseSource.connect(filter)
  filter.connect(gainNode)
  gainNode.connect(ctx.destination)

  noiseSource.start()
  lfo.start()

  return () => {
    noiseSource.stop()
    lfo.stop()
    noiseSource.disconnect()
    lfo.disconnect()
    filter.disconnect()
    gainNode.disconnect()
    lfoGain.disconnect()
  }
}

const startBirds = (ctx) => {
  const masterGain = ctx.createGain()
  const timeouts = new Set()
  let stopped = false

  masterGain.gain.value = 0.12
  masterGain.connect(ctx.destination)

  const chirp = () => {
    if (stopped) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    const startFreq = 1800 + Math.random() * 1400
    const endFreq = startFreq + 700 + Math.random() * 900
    const duration = 0.09 + Math.random() * 0.08

    osc.type = 'sine'
    osc.frequency.setValueAtTime(startFreq, now)
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.45)
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.85, now + duration)

    filter.type = 'bandpass'
    filter.frequency.value = 2800
    filter.Q.value = 8

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.32, now + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(masterGain)
    osc.start(now)
    osc.stop(now + duration + 0.03)

    osc.onended = () => {
      osc.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
  }

  const schedule = () => {
    if (stopped) return
    chirp()
    if (Math.random() > 0.45) {
      const pairDelay = window.setTimeout(chirp, 120 + Math.random() * 180)
      timeouts.add(pairDelay)
    }

    const delay = 1200 + Math.random() * 2800
    const next = window.setTimeout(schedule, delay)
    timeouts.add(next)
  }

  schedule()

  return () => {
    stopped = true
    timeouts.forEach((timeout) => window.clearTimeout(timeout))
    timeouts.clear()
    masterGain.disconnect()
  }
}

export default AmbientSound
