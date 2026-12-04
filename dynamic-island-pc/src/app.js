/* ============ Dynamic Island — renderer logic ============ */

const $ = (id) => document.getElementById(id);
const island = $('island');
const api = window.islandAPI || null;

/* ---------------- hover passthrough ---------------- */

let hovering = false;

document.addEventListener('mousemove', (e) => {
  const r = island.getBoundingClientRect();
  const pad = 6;
  const inside =
    e.clientX >= r.left - pad && e.clientX <= r.right + pad &&
    e.clientY >= r.top - pad && e.clientY <= r.bottom + pad;
  const insideOrDrag = inside || dragging;
  if (insideOrDrag !== hovering) {
    hovering = insideOrDrag;
    if (api) api.setHovering(insideOrDrag);
  }
});

/* ---------------- clock ---------------- */

const MONTHS = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const DAYS = ['вс','пн','вт','ср','чт','пт','сб'];

function tickClock() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  $('time').innerHTML = `${hh}<span class="colon">:</span>${mm}`;
  $('date').textContent = `${d.getDate()} ${MONTHS[d.getMonth()]}, ${DAYS[d.getDay()]}`;
}
tickClock();
setInterval(tickClock, 1000);

/* ---------------- battery ---------------- */

const batteryEl = $('battery');

function paintBattery(level, charging) {
  const pct = Math.round(level * 100);
  batteryEl.classList.toggle('charging', !!charging);
  batteryEl.classList.toggle('low', pct <= 20 && !charging);
  batteryEl.classList.toggle('mid', pct > 20 && pct <= 45 && !charging);
  $('batteryLevel').style.width = pct + '%';
  $('batteryPct').textContent = pct + '%';
}

if (navigator.getBattery) {
  navigator.getBattery().then((b) => {
    const update = () => paintBattery(b.level, b.charging);
    update();
    b.addEventListener('levelchange', update);
    b.addEventListener('chargingchange', update);
  });
} else {
  paintBattery(0.87, false);
}

/* ---------------- expand / collapse + manual drag ---------------- */

const INTERACTIVE = 'button, input, .progress, .note, .notes-list, .tabs';

let pressing = false;
let dragging = false;
let pressX = 0;
let pressY = 0;
let posX = 0;
let posY = 0;

island.addEventListener('animationend', () => {
  island.style.animation = 'none';
});

island.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || e.target.closest(INTERACTIVE)) return;
  pressing = true;
  dragging = false;
  pressX = e.screenX;
  pressY = e.screenY;
});

document.addEventListener('mousemove', (e) => {
  if (!pressing) return;
  const dx = e.screenX - pressX;
  const dy = e.screenY - pressY;
  if (!dragging && Math.abs(dx) + Math.abs(dy) > 6) {
    dragging = true;
    island.classList.add('dragging');
  }
  if (dragging) {
    if (api) {
      api.moveBy(e.screenX - pressX, e.screenY - pressY);
    } else {
      posX += e.screenX - pressX;
      posY += e.screenY - pressY;
      island.style.transform = `translate(${posX}px, ${posY}px)`;
    }
    pressX = e.screenX;
    pressY = e.screenY;
  }
});

document.addEventListener('mouseup', () => {
  if (!pressing) return;
  pressing = false;
  island.classList.remove('dragging');
  if (!dragging) toggleExpand();
  dragging = false;
});

function toggleExpand() {
  island.classList.toggle('expanded');
  if (!island.classList.contains('expanded') && document.activeElement) {
    document.activeElement.blur();
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && island.classList.contains('expanded')) toggleExpand();
});

/* ---------------- tabs ---------------- */

const ACCENTS = {
  music: ['#7c5cff', 'rgba(124, 92, 255, 0.35)'],
  timer: ['#2dd4bf', 'rgba(45, 212, 191, 0.35)'],
  notes: ['#ff5c8a', 'rgba(255, 92, 138, 0.35)']
};

let activeTab = 'music';

document.querySelectorAll('.tab').forEach((tab, i) => {
  tab.addEventListener('click', () => {
    const name = tab.dataset.tab;
    if (name === activeTab) return;
    setAccent(name);
    island.classList.add('switching');
    setTimeout(() => {
      activeTab = name;
      document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      $('tabIndicator').style.transform = `translateX(${i * 100}%)`;
      document.querySelectorAll('.tab-page').forEach((p) =>
        p.classList.toggle('active', p.id === 'page' + name[0].toUpperCase() + name.slice(1))
      );
      setTimeout(() => island.classList.remove('switching'), 30);
    }, 200);
  });
});

function setAccent(name) {
  const [color, soft] = ACCENTS[name] || ACCENTS.music;
  document.documentElement.style.setProperty('--accent', color);
  document.documentElement.style.setProperty('--accent-soft', soft);
}

/* ---------------- notes ---------------- */

let notes = [];
try { notes = JSON.parse(localStorage.getItem('island-notes') || '[]'); } catch (_) { notes = []; }

const notesList = $('notesList');
const notesEmpty = $('notesEmpty');

function saveNotes() {
  try { localStorage.setItem('island-notes', JSON.stringify(notes)); } catch (_) {}
}

function refreshDot() {
  $('camDot').classList.toggle('hidden', notes.length === 0);
}

function renderNotes() {
  notesList.innerHTML = '';
  notes.forEach((text, idx) => {
    const row = document.createElement('div');
    row.className = 'note';
    const span = document.createElement('span');
    span.className = 'note-text';
    span.textContent = text;
    const del = document.createElement('button');
    del.className = 'note-del';
    del.textContent = '×';
    del.title = 'Удалить';
    del.addEventListener('click', () => {
      row.classList.add('leaving');
      setTimeout(() => {
        notes.splice(idx, 1);
        saveNotes();
        renderNotes();
        refreshDot();
      }, 220);
    });
    row.append(span, del);
    notesList.appendChild(row);
  });
  notesEmpty.style.display = notes.length ? 'none' : 'flex';
  refreshDot();
}

function addNote() {
  const input = $('noteInput');
  const text = input.value.trim();
  if (!text) return;
  notes.unshift(text);
  input.value = '';
  saveNotes();
  renderNotes();
}

$('btnAddNote').addEventListener('click', addNote);
$('noteInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addNote();
});
renderNotes();

/* ---------------- timer ---------------- */

const RING_LEN = 351.86;
let timerTotal = 5 * 60;
let timerLeft = timerTotal;
let timerRunning = false;
let timerTick = null;
let presetMin = 5;

const ringFg = $('ringFg');

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function paintTimer() {
  $('timerValue').textContent = fmt(timerLeft);
  const frac = timerTotal > 0 ? timerLeft / timerTotal : 0;
  ringFg.style.strokeDashoffset = String(RING_LEN * (1 - frac));
  $('pageTimer').classList.toggle('running', timerRunning);
  $('btnTimerToggle').classList.toggle('playing', timerRunning);
}

function stopTimerTick() {
  timerRunning = false;
  clearInterval(timerTick);
  timerTick = null;
  paintTimer();
}

function timerDone() {
  stopTimerTick();
  timerLeft = timerTotal;
  paintTimer();
  island.classList.add('alert');
  chime();
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification('Dynamic Island', { body: `Таймер на ${presetMin} мин завершён! ⏰` });
  }
  setTimeout(() => island.classList.remove('alert'), 6000);
}

function startTimer() {
  if (timerRunning) return;
  if (timerLeft <= 0) timerLeft = timerTotal;
  timerRunning = true;
  paintTimer();
  timerTick = setInterval(() => {
    timerLeft -= 0.2;
    if (timerLeft <= 0) {
      timerDone();
      return;
    }
    paintTimer();
  }, 200);
}

document.querySelectorAll('.preset').forEach((p) => {
  p.addEventListener('click', () => {
    document.querySelectorAll('.preset').forEach((x) => x.classList.remove('active'));
    p.classList.add('active');
    presetMin = parseInt(p.dataset.min, 10);
    timerTotal = presetMin * 60;
    timerLeft = timerTotal;
    stopTimerTick();
  });
});

$('btnTimerToggle').addEventListener('click', () => {
  if (timerRunning) stopTimerTick();
  else startTimer();
});

$('btnTimerReset').addEventListener('click', () => {
  timerLeft = timerTotal;
  stopTimerTick();
});

paintTimer();

/* ---------------- audio engine ---------------- */

let ctx = null;
let master = null;
let analyser = null;
let audioEl = null;
let mediaSrc = null;

function ensureAudio() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = ($('volume').value / 100) * 0.9;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 64;
  analyser.smoothingTimeConstant = 0.75;
  master.connect(analyser);
  analyser.connect(ctx.destination);

  audioEl = new Audio();
  audioEl.loop = true;
  audioEl.addEventListener('timeupdate', () => {
    if (current && current.kind === 'file' && audioEl.duration) {
      setProgress(audioEl.currentTime / audioEl.duration);
    }
  });
}

const noteHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

function kick(t) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.14);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.25);
}

let noiseBuf = null;
function hat(t, open) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7000;
  const g = ctx.createGain();
  const dur = open ? 0.18 : 0.05;
  g.gain.setValueAtTime(open ? 0.18 : 0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(hp).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

function pad(t, freqs, dur) {
  freqs.forEach((f) => {
    [0, 4].forEach((detune) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = detune;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.35);
      g.gain.setValueAtTime(0.05, t + dur - 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp).connect(g).connect(master);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  });
}

function pluck(t, freq) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.16, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.55);
}

function chime() {
  ensureAudio();
  if (ctx.state === 'suspended') ctx.resume();
  const t = ctx.currentTime;
  [880, 1108.7, 1318.5].forEach((f, i) => pluck(t + i * 0.12, f));
}

/* ---------------- playlist (generated demo tracks) ---------------- */

const DEMO_TRACKS = [
  {
    kind: 'demo', title: 'Neon Skyline', artist: 'Island Demo · синтез в реальном времени',
    bpm: 96, dur: 96,
    chords: [[57, 60, 64], [62, 65, 69], [55, 59, 62], [53, 57, 60]]
  },
  {
    kind: 'demo', title: 'Midnight Drive', artist: 'Island Demo · synthwave loop',
    bpm: 112, dur: 84,
    chords: [[52, 55, 59], [50, 53, 57], [48, 52, 55], [50, 55, 58]]
  },
  {
    kind: 'demo', title: 'Rain On Glass', artist: 'Island Demo · lo-fi mood',
    bpm: 78, dur: 108,
    chords: [[48, 51, 55, 58], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]]
  }
];

let playlist = DEMO_TRACKS.slice();
let trackIdx = 0;
let current = playlist[0];

let playing = false;
let step = 0;
let seqTimer = null;
let demoStart = 0;

const eqEl = $('eq');
const visualizer = $('visualizer');
const BAR_COUNT = 26;

for (let i = 0; i < BAR_COUNT; i++) visualizer.appendChild(document.createElement('span'));
const vBars = [...visualizer.children];

function setProgress(frac) {
  $('progressFill').style.width = (Math.min(1, Math.max(0, frac)) * 100) + '%';
}

function paintTrack() {
  $('trackTitle').textContent = current.title;
  $('trackArtist').textContent = current.artist;
}

function startDemoSequence() {
  ensureAudio();
  if (ctx.state === 'suspended') ctx.resume();
  step = 0;
  demoStart = ctx.currentTime;
  const stepDur = 60 / current.bpm / 2;

  seqTimer = setInterval(() => {
    const t = ctx.currentTime + 0.05;
    const bar = Math.floor(step / 8) % current.chords.length;
    const inBar = step % 8;
    const chord = current.chords[bar].map(noteHz);

    if (inBar === 0) pad(t, chord, stepDur * 8);
    if (inBar === 0 || inBar === 4 || (current.bpm < 90 && inBar === 6)) kick(t);
    if (inBar % 2 === 1) hat(t, inBar === 7);
    if (inBar === 2 || inBar === 5) pluck(t, chord[0] * 2);
    if (inBar === 6) pluck(t, chord[chord.length - 1] * 2);

    setProgress(((ctx.currentTime - demoStart) % current.dur) / current.dur);
    step++;
  }, stepDur * 1000);
}

function stopDemoSequence() {
  clearInterval(seqTimer);
  seqTimer = null;
}

function play() {
  ensureAudio();
  if (ctx.state === 'suspended') ctx.resume();
  playing = true;
  island.classList.add('playing');
  $('btnPlay').classList.add('playing');
  eqEl.classList.add('playing');
  $('disc').classList.add('spinning');
  if (current.kind === 'file') {
    audioEl.play().catch(() => {});
  } else {
    startDemoSequence();
  }
}

function pause() {
  playing = false;
  island.classList.remove('playing');
  $('btnPlay').classList.remove('playing');
  eqEl.classList.remove('playing');
  $('disc').classList.remove('spinning');
  if (current.kind === 'file') audioEl.pause();
  else stopDemoSequence();
  vBars.forEach((b) => (b.style.transform = 'scaleY(0.08)'));
}

function loadTrack(idx) {
  const wasPlaying = playing;
  pause();
  trackIdx = ((idx % playlist.length) + playlist.length) % playlist.length;
  current = playlist[trackIdx];
  if (current.kind === 'file') {
    audioEl.src = current.url;
  }
  setProgress(0);
  paintTrack();
  if (wasPlaying) play();
}

function nextTrack() { loadTrack(trackIdx + 1); }
function prevTrack() { loadTrack(trackIdx - 1); }

$('btnPlay').addEventListener('click', () => (playing ? pause() : play()));
$('btnNext').addEventListener('click', nextTrack);
$('btnPrev').addEventListener('click', prevTrack);

$('volume').addEventListener('input', (e) => {
  if (master) master.gain.value = (e.target.value / 100) * 0.9;
  if (audioEl) audioEl.volume = e.target.value / 100;
});

$('progress').addEventListener('click', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  const frac = (e.clientX - r.left) / r.width;
  if (current.kind === 'file' && audioEl.duration) {
    audioEl.currentTime = frac * audioEl.duration;
  }
  setProgress(frac);
});

paintTrack();

/* ---------------- drag & drop local files ---------------- */

document.addEventListener('dragover', (e) => {
  e.preventDefault();
  island.classList.add('drag-over');
});

document.addEventListener('dragleave', (e) => {
  if (e.relatedTarget === null) island.classList.remove('drag-over');
});

document.addEventListener('drop', (e) => {
  e.preventDefault();
  island.classList.remove('drag-over');
  ensureAudio();
  const file = [...(e.dataTransfer.files || [])].find(
    (f) => f.type.startsWith('audio') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(f.name)
  );
  if (!file) return;

  if (!mediaSrc) {
    mediaSrc = ctx.createMediaElementSource(audioEl);
    mediaSrc.connect(master);
  }
  playlist = [{
    kind: 'file',
    title: file.name.replace(/\.[^.]+$/, ''),
    artist: 'Локальный файл · ' + Math.round(file.size / 1024 / 1024 * 10) / 10 + ' МБ',
    url: URL.createObjectURL(file)
  }];
  trackIdx = 0;
  current = playlist[0];
  audioEl.src = current.url;
  setProgress(0);
  paintTrack();
  play();
});

/* ---------------- visualizer loop ---------------- */

const fftData = new Uint8Array(32);

function loop() {
  requestAnimationFrame(loop);
  if (!playing || !analyser) return;
  analyser.getByteFrequencyData(fftData);
  for (let i = 0; i < BAR_COUNT; i++) {
    const bin = Math.floor((i / BAR_COUNT) * 28) + 1;
    const v = fftData[bin] / 255;
    vBars[i].style.transform = `scaleY(${Math.max(0.08, v * 1.15).toFixed(3)})`;
  }
}
loop();

/* ---------------- quit shortcut ---------------- */

document.addEventListener('keydown', (e) => {
  if (e.altKey && e.shiftKey && e.code === 'KeyQ') {
    if (api) api.quit();
  }
});
