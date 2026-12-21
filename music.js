(() => {
  if (!window.AudioContext) return
  const picking = document.body.classList.contains('picking')
  const picker = document.createElement('select')
  picker.id = 'music'
  picker.setAttribute('aria-label', 'Music')
  if (picking) document.querySelector('#preview').after(picker)
  else document.querySelector('nav').prepend(picker)
  const dialog = document.querySelector('dialog')
  let audio, mix, noise, timer, next, step = 0

  // Each row is one bar of eighth notes. Zero leaves a rest.
  const roots = [41,43,40,45,41,43,45,43]
  const melody = [
    [76,0,79,81,0,79,76,72], [74,0,71,74,79,0,0,74],
    [76,0,79,83,0,79,76,0], [81,0,76,72,0,74,76,0],
    [76,79,81,0,84,0,81,79], [83,0,79,74,0,79,81,0],
    [84,0,83,81,0,76,72,0], [74,0,79,0,0,71,72,74]
  ]
  const tracks = {
    rush: {name:'Fox Rush', bpm:132, roots, melody, wave:'triangle'},
    neon: {name:'Neon Dash', bpm:154, wave:'square', roots:[38,34,41,36], melody:[
      [74,74,0,81,77,0,76,74], [70,0,74,77,82,81,77,0],
      [69,72,77,0,81,0,84,81], [79,76,72,0,76,79,0,73]
    ]},
    moon: {name:'Moon Glow', bpm:108, wave:'sine', roots:[45,42,38,40], melody:[
      [73,0,0,76,0,81,0,80], [78,0,73,0,69,0,0,73],
      [74,0,78,0,81,0,85,0], [83,0,0,80,76,0,71,0]
    ]}
  }
  for (const [id, song] of Object.entries(tracks)) picker.add(new Option('♫ '+song.name,id))
  picker.add(new Option('♫ Off','off'))
  try {
    const saved = localStorage.getItem('kitsuneMusic')
    if (saved === 'off' || Object.hasOwn(tracks, saved)) picker.value = saved
  } catch {}
  let track = tracks[picker.value]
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
    const {bpm, roots, melody, wave} = track
    const beat = 30 / bpm
    next = Math.max(next, audio.currentTime + .01)
    while (next < audio.currentTime + .15) {
      const bar = Math.floor(step / 8), i = step % 8
      const note = melody[bar][i]
      if (note) {
        tone(note, next, wave === 'square' ? .055 : .12, .38, wave)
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
      step = (step + 1) % (8 * melody.length)
      next += beat
    }
  }
  function sync() {
    if (!track || document.hidden || dialog.open) {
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
    if (!track || event?.target === picker) return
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
  picker.onkeydown = event => event.stopPropagation()
  picker.onchange = () => {
    try { localStorage.setItem('kitsuneMusic', picker.value) } catch {}
    clearInterval(timer)
    timer = null
    audio?.close()
    audio = null
    step = 0
    track = tracks[picker.value]
    start()
    picker.blur()
  }
  new MutationObserver(sync).observe(dialog, {attributeFilter:['open']})
  document.addEventListener('visibilitychange', sync)
  if (picking) picker.onpointerdown = () => start()
  else {
    document.addEventListener('keydown', start)
    document.addEventListener('pointerdown', start)
  }
  sync()
})()
