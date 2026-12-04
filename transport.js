"use strict";

class GardenPlayback {
  constructor({ settings = { ...GARDEN_DEFAULTS }, pattern = new GardenPattern(), onFlower, onFinish } = {}) {
    this.context = new AudioContext();
    this.settings = settings;
    this.pattern = pattern;
    this.onFlower = onFlower;
    this.onFinish = onFinish;
    this.sound = null;
    this.tempo = settings.tempo;
    this.nextStep = 0;
    this.nextStepTime = 0;
    this.endStep = settings.loop ? Infinity : LOOP_STEPS;
    this.scheduledBar = -1;
    this.currentCue = null;
    this.upcoming = [];
    this.timer = null;
  }

  get isPlaying() {
    return this.timer !== null;
  }

  get positionInBars() {
    const now = this.context.currentTime;
    this.advancePlayhead(now);
    if (!this.currentCue) return 0;
    const { step, time, duration } = this.currentCue;
    const fraction = Math.min(0.99999, Math.max(0, (now - time) / duration));
    return ((step % LOOP_STEPS) + fraction) / STEPS_PER_BAR;
  }

  async play() {
    if (this.isPlaying) return;
    await this.context.resume();

    if (this.sound) {
      this.sound.fadeOutput(this.context.currentTime, MASTER_LEVEL);
    } else {
      this.tempo = this.settings.tempo;
      this.nextStepTime = this.context.currentTime + 0.1;
      this.sound = new GardenSound(this.context, this.nextStepTime, this.settings);
    }

    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
  }

  async pause() {
    // Suspending the audio clock preserves the bar and all scheduled notes.
    this.clearTimer();
    this.sound?.releaseFlowers();
    await this.fadeToSilence();
    await this.context.suspend();
  }

  async close() {
    this.clearTimer();
    this.sound?.releaseFlowers();
    await this.fadeToSilence();
    if (this.context.state !== 'closed') await this.context.close();
  }

  playFlower(note) {
    if (!this.isPlaying || this.context.state !== 'running') return null;
    const time = this.context.currentTime + 0.008;
    const release = this.sound.holdFlower(time, note);
    if (this.settings.flowersVolume > 0) {
      this.onFlower?.({ note, time, duration: 1.15, strength: 1 });
    }
    return release;
  }

  clearTimer() {
    clearInterval(this.timer);
    this.timer = null;
  }

  async fadeToSilence() {
    if (!this.sound || this.context.state !== 'running') return;
    this.sound.fadeOutput(this.context.currentTime, 0);
    await new Promise((resolve) => setTimeout(resolve, 85));
  }

  setControl(name, value) {
    this.settings[name] = value;
    if (name === 'loop') {
      this.advancePlayhead(this.context.currentTime);
      const currentStep = this.currentCue?.step ?? 0;
      this.endStep = value ? Infinity : (Math.floor(currentStep / LOOP_STEPS) + 1) * LOOP_STEPS;
    } else if (this.sound && name === 'smoothing') {
      const phase = PHASE_BY_BAR[Math.floor(this.positionInBars)];
      this.sound.applyPhase(phase, this.context.currentTime, value);
    } else if (this.sound && (name === 'rain' || name === 'rainVolume')) {
      this.sound.setRain(this.settings.rain, this.settings.rainVolume);
    } else if (this.sound && Object.hasOwn(this.sound.mix, name)) {
      this.sound.setMix(name, value);
    }
  }

  advancePlayhead(now) {
    while (this.upcoming.length && this.upcoming[0].time <= now) {
      this.currentCue = this.upcoming.shift();
    }
  }

  schedule() {
    if (this.context.state !== 'running') return;
    const now = this.context.currentTime;
    const horizon = now + 0.09;
    this.advancePlayhead(now);
    const duration = 60 / this.tempo / STEPS_PER_BEAT;
    const missed = Math.floor((now - this.nextStepTime) / duration);
    if (missed > 0 && this.nextStep < this.endStep) {
      const skipped = Math.min(missed, this.endStep - this.nextStep);
      this.nextStep += skipped;
      this.nextStepTime += skipped * duration;
    }

    while (this.nextStepTime <= horizon) {
      if (this.nextStep >= this.endStep) {
        const boundary = this.upcoming.find(({ step }) => step >= this.endStep)?.time ?? this.nextStepTime;
        if (now >= boundary) {
          void this.close().catch(console.error);
          this.onFinish?.(this);
        }
        return;
      }

      const time = this.nextStepTime;
      const stepDuration = this.scheduleStep(now, time);
      this.upcoming.push({ step: this.nextStep, time, duration: stepDuration });
      this.nextStep++;
      this.nextStepTime += stepDuration;
    }
  }

  scheduleStep(now, time) {
    const absoluteBar = Math.floor(this.nextStep / STEPS_PER_BAR);
    const bar = absoluteBar % LOOP_BARS;
    const step = this.nextStep % STEPS_PER_BAR;
    const phase = PHASE_BY_BAR[bar];
    const score = SEQUENCED_SCORE[bar];

    if (absoluteBar !== this.scheduledBar) {
      this.scheduledBar = absoluteBar;
      const start = Math.max(now, time);
      // Take tempo changes at a bar boundary, before scheduling that bar's chord.
      if (this.tempo !== this.settings.tempo) {
        this.tempo = this.settings.tempo;
        this.sound.setEffectTempo(this.tempo, start);
      }
      this.sound.applyPhase(phase, start, this.settings.smoothing);

      if (score.harmony) {
        const [notes, strength, beats = 4, attack = 0.46] = score.harmony;
        const length = (beats - step / STEPS_PER_BEAT) * 60 / this.tempo - (start - time);
        if (length > 0) this.sound.holdHarmony(start, notes, strength, length, attack);
      }
    }

    const beatSeconds = 60 / this.tempo;
    const stepDuration = beatSeconds / STEPS_PER_BEAT;
    const flowersStrength = this.pattern.strengthScale('flowers', bar, 6);
    const dewStrength = this.pattern.strengthScale('dew', bar, 5);
    const birdsStrength = this.pattern.strengthScale('birds', bar, 2);
    const nextBar = step + 1 === STEPS_PER_BAR ? (bar + 1) % LOOP_BARS : bar;
    const nextStep = (step + 1) % STEPS_PER_BAR;
    const [nextBird] = this.pattern.events('birds', nextBar, nextStep);
    for (const [offset, note, length, strength] of this.pattern.events('flowers', bar, step)) {
      const onset = Math.max(now, time + offset * beatSeconds);
      const duration = length * beatSeconds;
      const level = strength * flowersStrength;
      this.sound.sing(onset, note, duration, level, phase.attack);
      if (this.onFlower && this.settings.flowersVolume > 0) {
        this.onFlower({ note, time: onset, duration, strength: level });
      }
    }
    for (const [offset, note, strength] of this.pattern.events('dew', bar, step)) {
      this.sound.drop(Math.max(now, time + offset * beatSeconds), note, strength * dewStrength);
    }
    for (const [offset, scale, strength = 1] of this.pattern.events('birds', bar, step)) {
      const spacing = nextBird ? stepDuration + (nextBird[0] - offset) * beatSeconds : Infinity;
      this.sound.birdCall(Math.max(now, time + offset * beatSeconds), scale, strength * birdsStrength, spacing);
    }

    return stepDuration;
  }
}
