"use strict";

const TEMPO = 76;

const PHASES = [
  { name: "Начало", bars: 4, wind: 0.044, cutoff: 1050, attack: 0.34 },
  { name: "Рост", bars: 6, wind: 0.026, cutoff: 1580, attack: 0.21 },
  { name: "Бридж", bars: 4, wind: 0.051, cutoff: 1320, attack: 0.21 },
  { name: "Цветение", bars: 8, wind: 0.021, cutoff: 2450, attack: 0.14 },
  { name: "Затихание", bars: 6, wind: 0.044, cutoff: 1280, attack: 0.25 },
];

// Wide voicings keep the shared notes near each other as the bass moves.
const CHORDS = {
  dm: [50, 57, 65, 69],          // D3 A3 F4 A4
  dmAdd9: [50, 57, 65, 76],      // D3 A3 F4 E5
  bbMaj7: [46, 57, 62, 65],      // Bb2 A3 D4 F4
  fAdd9OverA: [45, 53, 60, 67],  // A2 F3 C4 G4
  c: [48, 55, 60, 64],           // C3 G3 C4 E4
  gm7: [43, 58, 62, 65],         // G2 Bb3 D4 F4
};

// Flowers: [beat, MIDI note, length in beats, strength].
// Dew: [beat, MIDI note, strength]. Harmony: [voicing, strength, beats, attack in seconds].
const SCORE = [
  // The D pedal swells under a single phrase that crosses the first bar line.
  {
    harmony: [[50, 57], 0.44, 8, 1.65],
    flowers: [[0.65, 62, 2.0, 0.41], [2.78, 65, 1.55, 0.49]],
    dew: [],
  },
  {
    flowers: [[0.53, 69, 1.55, 0.56], [2.23, 65, 1.56, 0.51]],
    dew: [[3.35, 81, 0.24]],
  },
  {
    harmony: [CHORDS.dmAdd9, 0.52],
    flowers: [[0.5, 65, 1.5, 0.50], [2.15, 69, 1.65, 0.55]],
    dew: [[1.9, 74, 0.27]],
  },
  {
    harmony: [CHORDS.bbMaj7, 0.54],
    flowers: [[0.2, 65, 1.55, 0.53], [2.45, 62, 1.35, 0.54]],
    dew: [[2.05, 77, 0.35], [3.6, 74, 0.28]],
  },
  // The question rises D–F–A. The answer falls F–D, then G–E.
  {
    harmony: [CHORDS.dm, 0.76],
    flowers: [[0, 62, 1.25, 0.74], [1.5, 65, 0.8, 0.66], [2.5, 69, 1.35, 0.77]],
    dew: [[1.25, 74, 0.47], [3.75, 77, 0.44]],
  },
  {
    harmony: [CHORDS.bbMaj7, 0.72],
    flowers: [[0, 65, 1.55, 0.73], [2, 62, 1.68, 0.63]],
    dew: [[1.75, 82, 0.39], [3.5, 77, 0.34]],
  },
  {
    harmony: [CHORDS.fAdd9OverA, 0.75],
    flowers: [[0.25, 65, 1.07, 0.67], [1.5, 69, 1.08, 0.71], [2.75, 72, 1.12, 0.73]],
    dew: [[1.25, 72, 0.41], [2.5, 77, 0.34]],
  },
  {
    harmony: [CHORDS.c, 0.68],
    flowers: [[0, 67, 1.85, 0.66], [2.25, 64, 1.42, 0.59]],
    dew: [[1.9, 79, 0.36], [3.5, 76, 0.31]],
  },
  {
    harmony: [CHORDS.gm7, 0.67],
    flowers: [[0.35, 70, 1.10, 0.66], [1.65, 67, 0.72, 0.59], [2.8, 65, 0.96, 0.58]],
    dew: [[1.15, 74, 0.41], [2.5, 82, 0.37], [3.65, 79, 0.31]],
  },
  {
    harmony: [CHORDS.dm, 0.61],
    flowers: [[0.15, 69, 1.36, 0.62], [1.85, 62, 1.57, 0.55]],
    dew: [[1.55, 77, 0.35], [3.55, 74, 0.30]],
  },
  // The melody pauses. The harmony keeps moving underneath the birds.
  {
    harmony: [CHORDS.gm7, 0.51],
    flowers: [],
    dew: [[0.35, 74, 0.34], [2.85, 79, 0.31]],
    birds: [[1.25, 0.92]],
  },
  {
    harmony: [CHORDS.bbMaj7, 0.49],
    flowers: [],
    dew: [[0.65, 77, 0.31], [3.25, 82, 0.32]],
    birds: [[1.9, 1.01]],
  },
  {
    harmony: [CHORDS.dmAdd9, 0.54],
    flowers: [],
    dew: [[2.55, 81, 0.34]],
    birds: [[0.95, 0.87]],
  },
  {
    harmony: [CHORDS.bbMaj7, 0.56],
    flowers: [[3.25, 65, 0.56, 0.45]],
    dew: [[2, 77, 0.29]],
    birds: [[0.4, 1.05]],
  },
  // Bloom opens in two waves. Keep the highest phrase for the second wave.
  {
    harmony: [CHORDS.dm, 0.85],
    flowers: [[0, 62, 1.18, 0.73], [1.45, 65, 0.88, 0.69], [2.65, 69, 1.24, 0.75]],
    dew: [[0.65, 74, 0.43], [2.20, 77, 0.44], [3.65, 81, 0.37]],
  },
  {
    harmony: [CHORDS.bbMaj7, 0.92],
    flowers: [[0, 65, 1.33, 0.74], [1.65, 69, 0.72, 0.66], [2.62, 70, 1.18, 0.75]],
    dew: [[1.4, 77, 0.45], [2.45, 82, 0.46], [3.75, 77, 0.38]],
  },
  {
    harmony: [CHORDS.fAdd9OverA, 0.90],
    flowers: [[0.18, 65, 1.1, 0.72], [1.52, 69, 0.93, 0.75], [2.68, 72, 1.17, 0.78]],
    dew: [[0.85, 72, 0.42], [2.3, 81, 0.47], [3.63, 84, 0.43]],
  },
  {
    harmony: [CHORDS.c, 0.92],
    flowers: [[0, 67, 1.62, 0.75], [1.9, 72, 0.93, 0.72], [3.2, 64, 0.61, 0.62]],
    dew: [[0.62, 76, 0.42], [1.70, 79, 0.48], [2.94, 84, 0.44]],
  },
  {
    harmony: [CHORDS.dm, 0.98],
    flowers: [
      [0, 62, 1.22, 0.80], [0.72, 69, 0.68, 0.36],
      [1.5, 65, 0.76, 0.78], [1.88, 72, 0.50, 0.41],
      [2.5, 69, 1.32, 0.89], [2.85, 74, 0.86, 0.38],
    ],
    dew: [[0.5, 74, 0.55], [1.25, 77, 0.56], [2.25, 81, 0.49], [3.7, 74, 0.43]],
  },
  {
    harmony: [CHORDS.bbMaj7, 1.04],
    flowers: [[0, 65, 1.27, 0.83], [1.48, 69, 0.47, 0.71], [2, 74, 1.55, 0.88], [2.27, 69, 0.88, 0.41]],
    dew: [[0.75, 77, 0.54], [1.25, 82, 0.52], [2.75, 86, 0.49], [3.5, 77, 0.45]],
  },
  {
    harmony: [CHORDS.fAdd9OverA, 1.17],
    flowers: [
      [0.23, 65, 0.87, 0.83], [1.20, 69, 0.71, 0.84], [2, 72, 0.76, 0.93],
      [2.85, 77, 1.10, 0.98], [2.96, 72, 0.93, 0.53], [3.22, 69, 0.69, 0.43],
    ],
    dew: [[0.7, 77, 0.60], [1.65, 81, 0.56], [2.43, 84, 0.61], [3.72, 79, 0.46]],
  },
  {
    harmony: [CHORDS.c, 0.93],
    flowers: [[0, 76, 1.29, 0.85], [1.55, 72, 0.70, 0.76], [2.5, 67, 1.23, 0.71], [2.72, 64, 0.86, 0.35]],
    dew: [[0.68, 76, 0.44], [1.35, 79, 0.48], [2.31, 84, 0.44], [3.45, 79, 0.35]],
  },
  // A slower answer leads back to D; the last chord carries into the final bar.
  {
    harmony: [CHORDS.gm7, 0.65],
    flowers: [[0.5, 70, 1.5, 0.58], [2.25, 67, 1.45, 0.53]],
    dew: [[2, 74, 0.33]],
  },
  {
    harmony: [CHORDS.bbMaj7, 0.55],
    flowers: [[0, 65, 1.65, 0.51], [2.25, 62, 1.25, 0.43]],
    dew: [[1.95, 77, 0.27]],
  },
  {
    harmony: [CHORDS.gm7, 0.49],
    flowers: [[0.75, 67, 1.65, 0.49], [2.65, 65, 1.02, 0.42]],
    dew: [[2.3, 74, 0.26]],
  },
  {
    harmony: [CHORDS.bbMaj7, 0.44],
    flowers: [[1.2, 65, 2.0, 0.43]],
    dew: [],
  },
  {
    harmony: [CHORDS.dmAdd9, 0.45, 6.5],
    flowers: [[0, 62, 2.55, 0.43]],
    dew: [],
  },
  { flowers: [], dew: [] },
];

const LOOP_BARS = SCORE.length;
const PHASE_BY_BAR = PHASES.flatMap((phase) => Array(phase.bars).fill(phase));
const MASTER_LEVEL = 0.85;
const RAIN_LEVEL = 0.22;
const EFFECT_MIX = {
  reverb: { wetMax: 0.94, dryReduction: 0.24 },
  echo: { wetMax: 0.92, dryReduction: 0.20 },
  chorus: { wetMax: 0.82, dryReduction: 0.32 },
};
const GARDEN_DEFAULTS = Object.freeze({
  tempo: TEMPO, loop: true, rain: false, rainVolume: 35, smoothing: 48,
  reverb: 52, echo: 40, chorus: 0,
  flowersVolume: 76, dewVolume: 67, birdsVolume: 80,
  flowersPan: -20, dewPan: 29, birdsPan: -42,
});

function midiFrequency(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function echoFeedbackLevel(amount) {
  return 0.15 + amount * 0.18;
}

function rainVolume(value) {
  return RAIN_LEVEL * value / GARDEN_DEFAULTS.rainVolume;
}

class GardenSound {
  constructor(context, startTime, settings = GARDEN_DEFAULTS) {
    this.context = context;
    this.output = context.createGain();
    this.output.gain.setValueAtTime(0, startTime);
    this.output.gain.linearRampToValueAtTime(MASTER_LEVEL, startTime + 0.22);

    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 6;
    limiter.ratio.value = 6;
    this.output.connect(limiter).connect(context.destination);

    this.flowerWave = this.createWave([1, 0.22, 0.10, 0.045]);
    this.dewWave = this.createWave([1, 0.13, 0.035]);
    this.harmonyWave = this.createWave([1, 0.26, 0.085]);

    const flowers = this.createChannel('lowpass', PHASES[0].cutoff, settings.flowersVolume / 100, settings.flowersPan / 100);
    const room = context.createConvolver();
    room.buffer = this.createRoomImpulse();
    const reverbMix = this.createEffectMix('reverb', settings.reverb, flowers);
    const reverbPredelay = context.createDelay(0.1);
    reverbPredelay.delayTime.value = 0.034;
    flowers.input.connect(reverbPredelay).connect(room).connect(reverbMix).connect(flowers.level);
    this.flowerInput = flowers.input;
    this.automaticFlowers = this.createGain(1);
    this.manualFlowers = this.createGain(1);
    this.manualReleases = new Set();
    this.automaticFlowers.connect(this.flowerInput);
    this.manualFlowers.connect(this.flowerInput);

    const dew = this.createChannel('highpass', 340, settings.dewVolume / 100, settings.dewPan / 100);
    this.dewDelay = context.createDelay(2);
    this.dewDelay.delayTime.value = 45 / settings.tempo;
    const echoMix = this.createEffectMix('echo', settings.echo, dew);
    const echoFilter = this.createFilter('lowpass', 1900);
    const echoFeedback = this.createGain(echoFeedbackLevel(settings.echo / 100));
    dew.input.connect(this.dewDelay).connect(echoFilter);
    echoFilter.connect(echoFeedback).connect(this.dewDelay);
    echoFilter.connect(echoMix).connect(dew.level);
    this.echoFeedback = echoFeedback.gain;
    this.dewInput = dew.input;

    const harmony = this.createChannel('lowpass', 1040, 0.82, 0);
    const harmonyRoom = context.createConvolver();
    harmonyRoom.buffer = room.buffer;
    harmony.input.connect(harmonyRoom).connect(this.createGain(0.16)).connect(harmony.level);
    this.harmonyInput = harmony.input;

    const birds = this.createChannel('lowpass', 6800, settings.birdsVolume / 100, settings.birdsPan / 100);
    this.birdInput = birds.input;
    const chorusMix = this.createEffectMix('chorus', settings.chorus, birds);
    this.createStereoChorus(birds.input, startTime).connect(chorusMix).connect(birds.level);

    this.windLevel = this.createWind(startTime);
    this.rainLevel = this.createRain(startTime, settings.rain ? rainVolume(settings.rainVolume) : 0);
    this.effectDry = { reverb: flowers.dry.gain, echo: dew.dry.gain, chorus: birds.dry.gain };
    this.mix = {
      reverb: reverbMix.gain,
      echo: echoMix.gain,
      chorus: chorusMix.gain,
      flowersVolume: flowers.level.gain,
      dewVolume: dew.level.gain,
      birdsVolume: birds.level.gain,
      flowersPan: flowers.panner.pan,
      dewPan: dew.panner.pan,
      birdsPan: birds.panner.pan,
    };
  }

  createGain(value) {
    const node = this.context.createGain();
    node.gain.value = value;
    return node;
  }

  createWave(partials) {
    const imaginary = Float32Array.from([0, ...partials]);
    return this.context.createPeriodicWave(new Float32Array(imaginary.length), imaginary);
  }

  createFilter(type, frequency) {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    return node;
  }

  createChannel(filterType, cutoff, volume, pan) {
    const input = this.createFilter(filterType, cutoff);
    const dry = this.createGain(1);
    const level = this.createGain(volume);
    const panner = this.context.createStereoPanner();
    panner.pan.value = pan;
    input.connect(dry).connect(level).connect(panner).connect(this.output);
    return { input, dry, level, panner };
  }

  createEffectMix(name, value, channel) {
    const amount = value / 100;
    const { wetMax, dryReduction } = EFFECT_MIX[name];
    channel.dry.gain.value = 1 - amount * dryReduction;
    return this.createGain(wetMax * amount);
  }

  createStereoChorus(input, startTime) {
    const { context } = this;
    const stereo = context.createChannelMerger(2);
    const sweep = context.createOscillator();
    sweep.frequency.value = 1.05;
    const voices = [
      { delay: 0.018, depth: 0.006 },
      { delay: 0.034, depth: -0.009 },
    ];
    voices.forEach(({ delay, depth }, side) => {
      const copy = context.createDelay(0.07);
      copy.delayTime.value = delay;
      sweep.connect(this.createGain(depth)).connect(copy.delayTime);
      input.connect(copy).connect(stereo, 0, side);
    });
    sweep.start(startTime);
    return stereo;
  }

  createRoomImpulse() {
    const { context } = this;
    const length = Math.round(context.sampleRate * 2.1);
    const impulse = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
      const samples = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const swell = Math.min(1, i / (context.sampleRate * 0.018));
        const decay = (1 - i / length) ** 3.2;
        samples[i] = (Math.random() * 2 - 1) * swell * decay;
      }
    }
    return impulse;
  }

  createWind(startTime) {
    const { context } = this;
    const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }

    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const lowCut = this.createFilter('highpass', 105);
    const shade = this.createFilter('lowpass', 560);
    const gust = this.createGain(0.72);
    const level = this.createGain(0);
    source.connect(lowCut).connect(shade).connect(gust).connect(level).connect(this.output);

    const drift = context.createOscillator();
    drift.frequency.value = 0.19;
    drift.connect(this.createGain(0.27)).connect(gust.gain);
    drift.connect(this.createGain(145)).connect(shade.frequency);
    drift.start(startTime);
    source.start(startTime);
    return level.gain;
  }

  createRain(startTime, volume) {
    const { context } = this;
    const { sampleRate } = context;
    const buffer = context.createBuffer(2, sampleRate * 4, sampleRate);
    const dropLength = Math.floor(sampleRate * 0.022);
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.24;
      for (let drop = 0; drop < 96; drop++) {
        const onset = Math.floor(Math.random() * (samples.length - dropLength));
        const strength = 0.18 + Math.random() * 0.46;
        for (let i = 0; i < dropLength; i++) {
          const attack = Math.min(1, i / (sampleRate * 0.0015));
          const decay = (1 - i / dropLength) ** 2;
          samples[onset + i] += (Math.random() * 2 - 1) * attack * decay * strength;
        }
      }
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const level = this.createGain(volume);
    source.connect(this.createFilter('highpass', 850))
      .connect(this.createFilter('lowpass', 5400)).connect(level).connect(this.output);
    source.start(startTime);
    return level.gain;
  }

  setEffectTempo(tempo, time) {
    this.dewDelay.delayTime.setTargetAtTime(45 / tempo, time, 0.06);
  }

  setRain(enabled, value) {
    this.rainLevel.setTargetAtTime(enabled ? rainVolume(value) : 0, this.context.currentTime, 0.16);
  }

  setMix(name, value) {
    const amount = value / 100;
    const time = this.context.currentTime;
    const profile = EFFECT_MIX[name];
    this.mix[name].setTargetAtTime(profile ? amount * profile.wetMax : amount, time, 0.035);
    if (profile) {
      this.effectDry[name].setTargetAtTime(1 - amount * profile.dryReduction, time, 0.035);
    }
    if (name === 'echo') {
      this.echoFeedback.setTargetAtTime(echoFeedbackLevel(amount), time, 0.05);
    }
  }

  applyPhase(phase, time, smoothing) {
    const ease = 0.12 + smoothing * 0.0075;
    this.windLevel.setTargetAtTime(phase.wind, time, ease + 0.22);
    this.flowerInput.frequency.setTargetAtTime(phase.cutoff, time, ease);
  }

  sing(time, note, length, strength, attackLimit) {
    const attack = Math.min(attackLimit, length * 0.37);
    const release = Math.min(0.44, length * 0.55);
    const end = time + length + release;
    const peak = strength * 0.22;
    const envelope = this.createGain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(peak, time + attack);
    envelope.gain.exponentialRampToValueAtTime(peak * 0.78, time + length);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);
    envelope.connect(this.automaticFlowers);
    this.startFlowerVoice(time, note, attack, length, envelope)(end);
  }

  startFlowerVoice(time, note, attack, vibratoRise, envelope) {
    const { context } = this;
    const pitch = midiFrequency(note);

    const voice = context.createOscillator();
    voice.setPeriodicWave(this.flowerWave);
    voice.frequency.setValueAtTime(pitch * 0.995, time);
    voice.frequency.exponentialRampToValueAtTime(pitch, time + attack);
    voice.connect(envelope);

    const vibrato = context.createOscillator();
    vibrato.frequency.value = 4.65;
    const depth = this.createGain(0);
    depth.gain.setValueAtTime(0, time);
    depth.gain.setValueAtTime(0, time + attack);
    depth.gain.linearRampToValueAtTime(7, time + vibratoRise);
    vibrato.connect(depth).connect(voice.detune);
    voice.start(time);
    vibrato.start(time);
    voice.onended = () => {
      voice.disconnect();
      vibrato.disconnect();
      depth.disconnect();
      envelope.disconnect();
    };
    return (end) => {
      voice.stop(end);
      vibrato.stop(end);
    };
  }

  holdFlower(time, note) {
    const attack = 0.065;
    const envelope = this.createGain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(0.15, time + attack);
    envelope.gain.setTargetAtTime(0.10, time + attack, 0.14);
    envelope.connect(this.manualFlowers);
    const stop = this.startFlowerVoice(time, note, attack, 0.32, envelope);

    const release = () => {
      if (!this.manualReleases.delete(release)) return;
      const now = Math.max(time, this.context.currentTime);
      const end = now + 0.24;
      this.holdGain(envelope.gain, now);
      envelope.gain.linearRampToValueAtTime(0, end);
      stop(end);
      this.balanceFlowers(now);
    };
    this.manualReleases.add(release);
    this.balanceFlowers(time);
    return release;
  }

  balanceFlowers(time) {
    const held = this.manualReleases.size;
    this.automaticFlowers.gain.setTargetAtTime(held ? 0.42 : 1, time, held ? 0.035 : 0.16);
    this.manualFlowers.gain.setTargetAtTime(1 / Math.sqrt(Math.max(1, held)), time, 0.03);
  }

  releaseFlowers() {
    for (const release of this.manualReleases) release();
  }

  holdHarmony(time, notes, strength, length, attackLimit) {
    const end = time + length;
    const attack = Math.min(attackLimit, length * 0.42);
    const fade = Math.min(0.46, length * 0.30);
    const envelope = this.createGain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(strength, time + attack);
    envelope.gain.setValueAtTime(strength, end - fade * 0.5);
    // Let adjacent chord envelopes overlap by a fraction of a beat.
    const releaseEnd = end + fade * 0.7;
    envelope.gain.linearRampToValueAtTime(0, releaseEnd);
    envelope.connect(this.harmonyInput);

    notes.forEach((note, index) => {
      const oscillator = this.context.createOscillator();
      oscillator.setPeriodicWave(this.harmonyWave);
      oscillator.frequency.value = midiFrequency(note);
      const level = this.createGain(index === 0 ? 0.079 : 0.045);
      const panner = this.context.createStereoPanner();
      panner.pan.value = [0, -0.38, 0.38, 0.16][index];
      oscillator.connect(level).connect(panner).connect(envelope);
      oscillator.start(time);
      oscillator.stop(releaseEnd);
      oscillator.onended = () => {
        oscillator.disconnect();
        level.disconnect();
        panner.disconnect();
        if (index === notes.length - 1) envelope.disconnect();
      };
    });
  }

  drop(time, note, strength) {
    const oscillator = this.context.createOscillator();
    const pitch = midiFrequency(note);
    oscillator.setPeriodicWave(this.dewWave);
    oscillator.frequency.setValueAtTime(pitch * 1.065, time);
    oscillator.frequency.exponentialRampToValueAtTime(pitch, time + 0.042);
    const envelope = this.createGain(0);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(strength * 0.18, time + 0.013);
    envelope.gain.exponentialRampToValueAtTime(strength * 0.024, time + 0.125);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.35);
    oscillator.connect(envelope).connect(this.dewInput);
    oscillator.start(time);
    oscillator.stop(time + 0.35);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
  }

  birdCall(time, scale, strength = 1, spacing = Infinity) {
    const chirps = [
      { offset: 0, duration: 0.093, pitch: 1870, bend: 1.31 },
      { offset: 0.138, duration: 0.076, pitch: 2220, bend: 1.24 },
      { offset: 0.255, duration: 0.128, pitch: 1670, bend: 1.32 },
    ];
    const last = chirps.at(-1);
    const stretch = Math.min(1, spacing / (last.offset + last.duration));
    for (const chirp of chirps) {
      const start = time + chirp.offset * stretch;
      const duration = chirp.duration * stretch;
      const end = start + duration;
      const pitch = chirp.pitch * scale;
      const oscillator = this.context.createOscillator();
      const envelope = this.createGain(0);
      oscillator.frequency.setValueAtTime(pitch, start);
      oscillator.frequency.exponentialRampToValueAtTime(pitch * chirp.bend, start + duration * 0.42);
      oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.87, end);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.029 * strength, start + 0.022 * stretch);
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(envelope).connect(this.birdInput);
      oscillator.start(start);
      oscillator.stop(end);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
    }
  }

  fadeOutput(time, level) {
    const gain = this.output.gain;
    this.holdGain(gain, time);
    gain.linearRampToValueAtTime(level, time + 0.06);
  }

  holdGain(gain, time) {
    if (typeof gain.cancelAndHoldAtTime === 'function') {
      gain.cancelAndHoldAtTime(time);
    } else {
      const currentLevel = gain.value;
      gain.cancelScheduledValues(time);
      gain.setValueAtTime(currentLevel, time);
    }
  }
}
