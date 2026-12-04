"use strict";

const tempoSlider = document.querySelector('#tempo-slider');
const tempoReadout = document.querySelector('.tempo-value');
const playButton = document.querySelector('.play');
const playbackError = document.querySelector('.playback-error');
const settings = { ...GARDEN_DEFAULTS };
const pattern = new GardenPattern();
const garden = new GardenScene(document.querySelector('.garden'));
const melodyKeys = new Map(Array.from(document.querySelectorAll('.live-melody button'), (key) => [key.dataset.key, key]));
const heldNotes = new Map();
let gardenPlayback = null;
let stepFrame;
let shownBar = 0;
let shownStep = -1;

function setControl(name, value) {
  if (gardenPlayback) gardenPlayback.setControl(name, value);
  else settings[name] = value;
}

for (const slider of document.querySelectorAll('.fader input[type="range"]')) {
  const fader = slider.closest('.fader');
  const min = Number(slider.min || 0);
  const max = Number(slider.max || 100);

  function showValue() {
    const level = ((slider.valueAsNumber - min) / (max - min)) * 100;
    fader.style.setProperty('--level', `${level}%`);

    if (slider === tempoSlider) {
      tempoReadout.value = `${slider.value} BPM`;
    }

    setControl(slider.dataset.setting, slider.valueAsNumber);
  }

  slider.addEventListener('input', showValue);
  showValue();
}

for (const toggle of document.querySelectorAll('.switch')) {
  setControl(toggle.dataset.setting, toggle.getAttribute('aria-checked') === 'true');
  toggle.addEventListener('click', () => {
    const enabled = toggle.getAttribute('aria-checked') !== 'true';
    toggle.setAttribute('aria-checked', String(enabled));
    setControl(toggle.dataset.setting, enabled);
  });
}

const tracks = Array.from(document.querySelectorAll('[data-voice]'), (row) => {
  const steps = [];
  for (let first = 0; first < STEPS_PER_BAR; first += STEPS_PER_BEAT) {
    const beat = document.createElement('div');
    beat.className = 'beat';
    for (let step = first; step < first + STEPS_PER_BEAT; step++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Шаг ${step + 1}`);
      steps.push(button);
      beat.append(button);
    }
    row.append(beat);
  }
  return { voice: row.dataset.voice, steps };
});
const resetButton = document.querySelector('.pattern-reset');

function drawSequence(bar, step) {
  shownBar = bar;
  shownStep = step;
  resetButton.disabled = !pattern.hasChanges;
  for (const track of tracks) {
    track.steps.forEach((button, index) => {
      const active = pattern.events(track.voice, bar, index).length > 0;
      button.setAttribute('aria-pressed', String(active));
      if (index === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }
}

function followSequence() {
  if (!gardenPlayback?.isPlaying) return;
  const position = gardenPlayback.positionInBars;
  garden.draw(position, gardenPlayback.context.currentTime, settings.smoothing);
  const bar = Math.floor(position);
  const step = Math.floor((position - bar) * STEPS_PER_BAR);
  if (bar !== shownBar || step !== shownStep) drawSequence(bar, step);
  stepFrame = requestAnimationFrame(followSequence);
}

for (const track of tracks) {
  track.steps.forEach((button, step) => {
    button.addEventListener('click', () => {
      pattern.toggle(track.voice, shownBar, step);
      drawSequence(shownBar, shownStep);
    });
  });
}

const shuffleButton = document.querySelector('.shuffle');
shuffleButton.disabled = false;
shuffleButton.addEventListener('click', () => {
  pattern.shuffleFlowers(shownBar);
  drawSequence(shownBar, shownStep);
});

resetButton.addEventListener('click', () => {
  pattern.reset();
  drawSequence(shownBar, shownStep);
});

drawSequence(0, -1);

function beginNote(key, source) {
  if (key.disabled || heldNotes.has(source)) return false;
  const release = gardenPlayback?.playFlower(Number(key.dataset.note));
  if (!release) return false;

  heldNotes.set(source, { key, release });
  key.dataset.held = 'true';
  return true;
}

function endNote(source) {
  const note = heldNotes.get(source);
  if (!note) return;

  heldNotes.delete(source);
  note.release();
  const stillHeld = Array.from(heldNotes.values()).some(({ key }) => key === note.key);
  if (!stillHeld) delete note.key.dataset.held;
}

function releaseAllNotes() {
  for (const source of heldNotes.keys()) endNote(source);
}

for (const key of melodyKeys.values()) {
  key.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !beginNote(key, `pointer:${event.pointerId}`)) return;
    key.setPointerCapture(event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    key.addEventListener(type, (event) => endNote(`pointer:${event.pointerId}`));
  }
  key.addEventListener('click', (event) => {
    if (event.detail !== 0) return;
    const source = Symbol();
    if (beginNote(key, source)) setTimeout(() => endNote(source), 240);
  });
}

document.addEventListener('keydown', (event) => {
  const key = melodyKeys.get(event.code);
  if (!key || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target instanceof Element && event.target.closest('textarea, [contenteditable], input:not([type="range"])')) return;

  const source = `keyboard:${event.code}`;
  if (heldNotes.has(source) || (!event.repeat && beginNote(key, source))) event.preventDefault();
});

document.addEventListener('keyup', (event) => endNote(`keyboard:${event.code}`));
window.addEventListener('blur', releaseAllNotes);

function showTransport(playing, label) {
  playButton.dataset.playing = String(playing);
  playButton.setAttribute('aria-label', label);
  if (!playing) releaseAllNotes();
  for (const key of melodyKeys.values()) key.disabled = !playing;
}

function resetTransport(session) {
  if (gardenPlayback !== session) return;
  gardenPlayback = null;
  cancelAnimationFrame(stepFrame);
  showTransport(false, 'Запустить');
  drawSequence(0, -1);
  garden.reset();
}

playButton.disabled = false;
playButton.addEventListener('click', async () => {
  if (playButton.hasAttribute('aria-busy')) return;
  playButton.setAttribute('aria-busy', 'true');
  playbackError.hidden = true;

  try {
    const session = gardenPlayback ??= new GardenPlayback({
      settings, pattern, onFinish: resetTransport, onFlower: (cue) => garden.enqueue(cue),
    });
    if (session.isPlaying) {
      await session.pause();
      cancelAnimationFrame(stepFrame);
      if (gardenPlayback === session) showTransport(false, 'Продолжить');
    } else {
      await session.play();
      if (gardenPlayback === session) {
        showTransport(true, 'Пауза');
        followSequence();
      }
    }
  } catch (error) {
    if (gardenPlayback) void gardenPlayback.close().catch(console.error);
    resetTransport(gardenPlayback);
    playbackError.textContent = 'Не удалось воспроизвести звук. Попробуй ещё раз.';
    playbackError.hidden = false;
    console.error(error);
  } finally {
    playButton.removeAttribute('aria-busy');
  }
});
