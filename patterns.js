"use strict";

const STEPS_PER_BEAT = 4;
const STEPS_PER_BAR = 16;
const LOOP_STEPS = LOOP_BARS * STEPS_PER_BAR;

function stepSlots(events) {
  const slots = Array.from({ length: STEPS_PER_BAR }, () => []);
  for (const [beat, ...parameters] of events) {
    const step = Math.floor(beat * STEPS_PER_BEAT);
    // Keep the original phrasing inside each editable step.
    slots[step].push([beat - step / STEPS_PER_BEAT, ...parameters]);
  }
  return slots;
}

const SEQUENCED_SCORE = SCORE.map(({ flowers, dew, birds = [], harmony }) => ({
  flowers: stepSlots(flowers), dew: stepSlots(dew), birds: stepSlots(birds), harmony,
}));

const BAR_VOICINGS = SCORE.reduce((voicings, bar) => {
  voicings.push(bar.harmony?.[0] ?? voicings.at(-1));
  return voicings;
}, []);

function phaseBars(bar) {
  return PHASE_BY_BAR.flatMap((phase, index) => phase === PHASE_BY_BAR[bar] ? [index] : []);
}

function nearestStep(slots, target, first, last) {
  let nearest = -1;
  for (let step = first; step < last; step++) {
    if (slots[step].length && (nearest === -1 || Math.abs(step - target) < Math.abs(nearest - target))) {
      nearest = step;
    }
  }
  return nearest;
}

class GardenPattern {
  constructor() {
    this.edits = { flowers: new Map(), dew: new Map(), birds: new Map() };
    this.flowerVariation = new Map();
  }

  get hasChanges() {
    return this.flowerVariation.size > 0 || Object.values(this.edits).some((track) => track.size > 0);
  }

  slots(voice, bar) {
    const variation = voice === 'flowers' ? this.flowerVariation.get(bar) : null;
    return variation ?? this.edits[voice].get(bar) ?? SEQUENCED_SCORE[bar][voice];
  }

  events(voice, bar, step) {
    return this.slots(voice, bar)[step];
  }

  strengthScale(voice, bar, reference) {
    const count = this.slots(voice, bar).reduce((total, notes) => total + notes.length, 0);
    return Math.sqrt(reference / Math.max(reference, count));
  }

  quietAccent(voice, bar, step) {
    const chord = BAR_VOICINGS[bar];
    const pitchClass = chord[1] % 12;
    if (voice === 'birds') return [[0, 0.88 + 0.06 * (step % 3), 0.9]];
    if (voice === 'dew') return [[0, 72 + pitchClass, 0.47]];

    const melody = SEQUENCED_SCORE[bar].flowers;
    const previous = nearestStep(melody, step, 0, step);
    const reference = previous === -1 ? nearestStep(melody, step, step + 1, STEPS_PER_BAR) : previous;
    const pitch = reference === -1 ? 60 + pitchClass : melody[reference][0][1];
    return [[0, pitch, 0.32, 0.53]];
  }

  toggle(voice, bar, step) {
    const turnOn = this.events(voice, bar, step).length === 0;
    for (const index of phaseBars(bar)) {
      const slots = this.slots(voice, index);
      if (Boolean(slots[step].length) === turnOn) continue;

      const edited = slots.slice();
      const original = SEQUENCED_SCORE[index][voice][step];
      edited[step] = turnOn ? (original.length ? original : this.quietAccent(voice, index, step)) : [];
      this.edits[voice].set(index, edited);
      if (voice === 'flowers') this.flowerVariation.delete(index);
    }
  }

  shuffleFlowers(bar) {
    for (const index of phaseBars(bar)) {
      const slots = this.edits.flowers.get(index) ?? SEQUENCED_SCORE[index].flowers;
      const moves = [];
      slots.forEach((notes, step) => {
        if (!notes.length || !notes.every((note) => note[2] <= 0.85 || note[3] <= 0.56)) return;
        for (const target of [step - 1, step + 1]) {
          const sameBeat = Math.floor(target / STEPS_PER_BEAT) === Math.floor(step / STEPS_PER_BEAT);
          if (sameBeat && !slots[target].length) moves.push([step, target]);
        }
      });
      if (moves.length) {
        // Change just one light accent per bar, without moving the main notes.
        const [from, to] = moves[Math.floor(Math.random() * moves.length)];
        const variation = slots.slice();
        variation[to] = slots[from];
        variation[from] = [];
        this.flowerVariation.set(index, variation);
      }
    }
  }

  reset() {
    for (const track of Object.values(this.edits)) track.clear();
    this.flowerVariation.clear();
  }
}
