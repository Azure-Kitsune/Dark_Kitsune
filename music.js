(() => {
  if (document.body.classList.contains('picking') || !window.AudioContext) return
  const button = document.createElement('button')
  document.querySelector('nav').prepend(button)
  const dialog = document.querySelector('dialog')
  let enabled = true
  try { enabled = localStorage.getItem('kitsuneMusic') !== 'off' } catch {}
  let audio, mix, noise, timer, next, step = 0

  // Eight bars of eighth notes at 132 BPM. Zero leaves a rest.
  const beat = 30 / 132
  const roots = [41,43,40,45,41,43,45,43]
  const melody = [
    [76,0,79,81,0,79,76,72], [74,0,71,74,79,0,0,74],
    [76,0,79,83,0,79,76,0], [81,0,76,72,0,74,76,0],
    [76,79,81,0,84,0,81,79], [83,0,79,74,0,79,81,0],
    [84,0,83,81,0,76,72,0], [74,0,79,0,0,71,72,74]
  ]
  function play(source, time, volume, length) {
    const gain = audio.createGain()
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(volume, time + .005)
    gain.gain.exponentialRampToValueAtTime(.0001, time + length)
    source.connect(gain).connect(mix)
    source.start(time)
    source.stop(time + length)
  }
  function tone(note, time, volume, length, type = 'triangle') {
    const osc = audio.createOscillator()
    osc.type = type
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
    play(osc, time, volume, length)
  }
  function schedule() {
    next = Math.max(next, audio.currentTime + .01)
    while (next < audio.currentTime + .15) {
      const bar = Math.floor(step / 8), i = step % 8
      const note = melody[bar][i]
      if (note) {
        tone(note, next, .12, .38)
        tone(note, next + beat * 1.5, .032, .32, 'sine')
      }
      if (i % 2 === 0) {
        const kick = audio.createOscillator()
        kick.frequency.setValueAtTime(145, next)
        kick.frequency.exponentialRampToValueAtTime(45, next + .09)
        play(kick, next, .24, .24)
      } else {
        tone(roots[bar] + (i === 5 ? 7 : 0), next, .22, .3)
      }
      const snare = i % 4 === 2
      if (snare || i % 2) {
        const drum = audio.createBufferSource()
        drum.buffer = noise
        play(drum, next, snare ? .09 : .045, snare ? .15 : .045)
      }
      step = (step + 1) % 64
      next += beat
    }
  }
  function sync() {
    button.textContent = enabled ? '♫' : '♫ ×'
    button.title = enabled ? 'Mute music' : 'Play music'
    button.setAttribute('aria-label', 'Music')
    button.setAttribute('aria-pressed', String(enabled))
    if (!enabled || document.hidden || dialog.open) {
      clearInterval(timer)
      timer = null
      audio?.suspend()
      return
    }
    if (!audio) return
    if (audio.state !== 'running') audio.resume()
    if (!timer) {
      schedule()
      timer = setInterval(schedule, 50)
    }
  }
  function start(event) {
    if (event?.target === button || !enabled) return
    if (!audio) {
      audio = new AudioContext()
      mix = audio.createGain()
      mix.gain.value = .55
      mix.connect(audio.destination)
      noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .16), audio.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      next = audio.currentTime + .03
    }
    if (!timer || audio.state !== 'running') sync()
  }
  button.onclick = () => {
    enabled = !enabled
    try { localStorage.setItem('kitsuneMusic', enabled ? 'on' : 'off') } catch {}
    if (enabled) start()
    else sync()
    button.blur()
  }
  new MutationObserver(sync).observe(dialog, {attributeFilter:['open']})
  document.addEventListener('visibilitychange', sync)
  document.addEventListener('keydown', start)
  document.addEventListener('pointerdown', start)
  sync()
})()
