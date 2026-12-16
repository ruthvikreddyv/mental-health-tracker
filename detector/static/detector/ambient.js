// A quiet, locally synthesized score. No audio files or microphone access.
(() => {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  const button = document.getElementById('ambience');
  if (!AudioEngine || !button) return;
  const key = 'moodnest_music_muted';
  let muted = false, context, master, timer, pauseTimer, next, bar = 0;
  try { muted = localStorage.getItem(key) === 'yes'; } catch {}
  const chords = [
    [50,57,61,66], [45,52,59,64], [47,54,57,62], [43,50,57,59],
    [50,57,64,66], [45,52,57,61], [47,54,62,66], [43,50,59,62]
  ];
  const melody = [69,76,73,69,71,66,69,62,66,73,76,73,71,69,66,64];
  function note(pitch, start, attack, duration, level) {
    const voice = context.createOscillator();
    const envelope = context.createGain();
    voice.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    const g = envelope.gain;
    g.setValueAtTime(0, start);
    g.linearRampToValueAtTime(level, start + attack);
    g.exponentialRampToValueAtTime(.00001, start + duration);
    voice.connect(envelope).connect(master);
    voice.onended = () => { voice.disconnect(); envelope.disconnect(); };
    voice.start(start);
    voice.stop(start + duration + .05);
  }
  function schedule() {
    if (context.state !== 'running' || muted || document.hidden) return;
    const now = context.currentTime;
    if (next > now + .55) return;
    next = Math.max(next, now + .05);
    chords[bar].forEach((pitch,i) => note(pitch, next + .32*i, 2.6, 16, .09));
    for (let i = 0; i < 2; i++) {
      const pitch = melody[bar*2+i], start = next + 1.7 + i*3.5;
      note(pitch,start,.12,7,.082);
      note(pitch+12,start,.08,3,.012);
      note(pitch,start+.68,.25,6,.021);
    }
    bar = (bar+1) % chords.length;
    next += 8;
  }
  function display() {
    const active = !muted && !document.hidden && context?.state === 'running';
    button.classList.toggle('playing',active);
    button.title = active ? 'Mute background music' : 'Play background music';
    button.setAttribute('aria-label',button.title);
  }
  function update() {
    clearTimeout(pauseTimer);
    clearInterval(timer);
    if (muted || document.hidden) {
      display();
      if (!context) return;
      master.gain.setTargetAtTime(0,context.currentTime,.045);
      pauseTimer = setTimeout(() => {
        if (muted || document.hidden) context.suspend().catch(display);
      },260);
      return;
    }
    try {
      if (!context) {
        context = new AudioEngine();
        master = context.createGain();
        master.gain.value = 0;
        master.connect(context.destination);
        next = context.currentTime;
        context.onstatechange = display;
      }
      context.resume().then(() => {
        if (muted || document.hidden) return;
        master.gain.setTargetAtTime(.26, context.currentTime, .42);
        clearInterval(timer);
        schedule();
        timer = setInterval(schedule,300);
        display();
      }).catch(display);
    } catch { display(); }
  }
  button.hidden = false;
  button.addEventListener('click', () => {
    muted = button.classList.contains('playing');
    try { localStorage.setItem(key,muted?'yes':'no'); } catch {}
    update();
  });
  document.addEventListener('click', event => {
    if (!button.contains(event.target) && !muted && context?.state !== 'running') update();
  });
  document.addEventListener('visibilitychange', () => { if (context) update(); });
})();