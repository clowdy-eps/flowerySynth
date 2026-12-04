"use strict";

const PETALS = {
  amber: { edge: '#ffd7aa', body: '#e78869', shade: '#962c48', glow: '#ffc292' },
  rose: { edge: '#ffd4cf', body: '#e380a0', shade: '#751f57', glow: '#ffb2b9' },
  mauve: { edge: '#f6c9e6', body: '#b67fae', shade: '#602454', glow: '#dfaedb' },
};

// Positions are fractions of the backdrop. Timing is in bars of the composition.
const PLANTS = [
  { x: 0.105, y: 0.53, root: 0.16, size: 0.13, appear: -0.75, open: 0.35, fade: 14.15, petals: 5, turn: -0.3, palette: 'amber' },
  { x: 0.25, y: 0.72, root: 0.21, size: 0.11, appear: 2.45, open: 3.8, fade: 13.6, petals: 6, turn: 0.3, palette: 'rose' },
  { x: 0.46, y: 0.85, root: 0.40, size: 0.082, appear: 6.2, open: 8.15, fade: 13.0, petals: 5, turn: 0.10, palette: 'amber' },
  { x: 0.585, y: 0.64, root: 0.50, size: 0.14, appear: 3.95, open: 5.25, fade: 13.7, petals: 6, turn: -0.2, palette: 'mauve' },
  { x: 0.72, y: 0.26, root: 0.65, size: 0.12, appear: 7.7, open: 9.0, fade: 12.45, petals: 5, turn: 0.36, palette: 'rose' },
  { x: 0.88, y: 0.72, root: 0.84, size: 0.09, appear: 8.4, open: 9.85, fade: 12.7, petals: 6, turn: -0.38, palette: 'amber' },
  { x: 0.94, y: 0.47, root: 0.92, size: 0.14, appear: 1.65, open: 4.2, fade: 14.0, petals: 5, turn: 0.2, palette: 'mauve' },
];

function gardenUnit(value) {
  return Math.min(1, Math.max(0, value));
}

function gardenEase(value) {
  const clamped = gardenUnit(value);
  return clamped * clamped * (3 - 2 * clamped);
}

// Preserve the visual timing within each phase when the music changes length.
const GARDEN_PHASE_LENGTHS = [2, 4, 2, 4, 4];

function gardenPositionAt(position) {
  let timeInPhase = position;
  let gardenPosition = 0;
  for (const [index, phase] of PHASES.entries()) {
    const length = GARDEN_PHASE_LENGTHS[index];
    if (timeInPhase < phase.bars) return gardenPosition + timeInPhase / phase.bars * length;
    gardenPosition += length;
    timeInPhase -= phase.bars;
  }
  return gardenPosition;
}

function paintPetal(palette) {
  const texture = document.createElement('canvas');
  texture.width = 192;
  texture.height = 224;
  const brush = texture.getContext('2d');
  const tint = brush.createLinearGradient(44, 13, 118, 221);
  tint.addColorStop(0, `${palette.edge}e8`);
  tint.addColorStop(0.35, `${palette.body}e0`);
  tint.addColorStop(0.78, `${palette.shade}d9`);
  tint.addColorStop(1, `${palette.shade}78`);
  brush.beginPath();
  brush.moveTo(96, 219);
  brush.bezierCurveTo(85, 177, 19, 116, 22, 65);
  brush.bezierCurveTo(20, 33, 54, 4, 87, 12);
  brush.bezierCurveTo(123, 0, 172, 25, 167, 73);
  brush.bezierCurveTo(161, 130, 113, 173, 96, 219);
  brush.fillStyle = tint;
  brush.fill();
  brush.strokeStyle = `${palette.edge}70`;
  brush.lineWidth = 2;
  brush.stroke();
  brush.save();
  brush.clip();

  const reflection = brush.createRadialGradient(64, 46, 0, 64, 46, 105);
  reflection.addColorStop(0, `${palette.edge}9c`);
  reflection.addColorStop(1, `${palette.edge}00`);
  brush.fillStyle = reflection;
  brush.fillRect(0, 0, texture.width, texture.height);

  brush.strokeStyle = `${palette.edge}46`;
  brush.lineWidth = 1.1;
  for (let vein = 0; vein < 5; vein++) {
    const offset = (vein - 2) * 15;
    brush.beginPath();
    brush.moveTo(96, 205);
    brush.quadraticCurveTo(80 + offset, 103, 90 + offset * 1.2, 39 + Math.abs(offset) * 0.48);
    brush.stroke();
  }
  brush.restore();
  return texture;
}

class GardenScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.brush = canvas.getContext('2d');
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.textures = Object.fromEntries(Object.entries(PETALS).map(([name, palette]) => [name, paintPetal(palette)]));
    this.pending = [];
    this.pulses = [];
    this.position = 0;
    this.time = 0;
    this.smoothing = 48;
    this.width = 0;
    this.height = 0;
    const observer = new ResizeObserver(() => this.resize());
    observer.observe(canvas);
    this.resize();
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.brush.setTransform(scale, 0, 0, scale, 0, 0);
    this.draw(this.position, this.time, this.smoothing);
  }

  enqueue(cue) {
    // Drop stale visual cues if a hidden tab has stopped drawing frames.
    while (this.pending.length && this.pending[0].time < cue.time - 2) this.pending.shift();
    this.pending.push(cue);
  }

  reset() {
    this.pending.length = 0;
    this.pulses.length = 0;
    this.draw(0, 0, this.smoothing);
  }

  growth(plant, position) {
    const soft = this.smoothing / 100;
    const shoot = gardenEase((position - plant.appear) / (1.45 + soft * 0.65));
    const fall = gardenEase((position - plant.fade) / (1.35 + soft * 0.6));
    const open = gardenEase((position - plant.open) / (1.1 + soft * 0.85));
    return { shoot, open: open * (1 - 0.7 * fall), visible: shoot * (1 - fall) };
  }

  draw(position, time, smoothing) {
    if (position + 1 < this.position) this.pulses.length = 0;
    this.smoothing = smoothing;
    this.position = position;
    this.time = time;
    const gardenPosition = gardenPositionAt(position);
    const growth = PLANTS.map((plant) => this.growth(plant, gardenPosition));
    const living = growth.flatMap((plant, index) => plant.visible > 0.15 ? [index] : []);
    while (this.pending.length && this.pending[0].time <= time) {
      const cue = this.pending.shift();
      if (!living.length || time - cue.time > 0.8) continue;
      const pitchPosition = gardenUnit((cue.note - 60) / 17);
      const flower = living[Math.round(pitchPosition * (living.length - 1))];
      this.pulses.push({ ...cue, flower });
    }

    const lights = new Float32Array(PLANTS.length);
    this.pulses = this.pulses.filter(({ time: onset, duration, flower, strength }) => {
      const age = time - onset;
      const hold = Math.min(0.72, duration * 0.56);
      const tail = 0.34 + smoothing * 0.008;
      if (age >= hold + tail) return false;
      const attack = gardenEase(age / 0.1);
      const decay = 1 - gardenEase((age - hold) / tail);
      lights[flower] = gardenUnit(lights[flower] + attack * decay * strength * 1.35);
      return true;
    });

    this.brush.clearRect(0, 0, this.width, this.height);
    const mobile = this.width < 720;
    PLANTS.forEach((plant, index) => {
      if (growth[index].visible > 0.002) this.plant(plant, growth[index], lights[index], time, index, mobile);
    });
  }

  plant(plant, { shoot, open, visible }, light, time, index, mobile) {
    const brush = this.brush;
    const palette = PETALS[plant.palette];
    const unit = Math.min(this.width, this.height);
    const sway = this.reducedMotion.matches ? 0 : Math.sin(time * 0.78 + index * 1.77) * unit * 0.011 * shoot;
    const rootX = this.width * plant.root;
    const rootY = this.height * 1.02;
    const x = rootX + (this.width * plant.x - rootX) * shoot + sway;
    const y = rootY - (rootY - this.height * plant.y) * shoot;
    const radius = unit * plant.size * (mobile ? 1.42 : 1) * (0.36 + shoot * 0.64);
    const breathing = this.reducedMotion.matches ? 0 : light;
    const opening = gardenUnit(open + breathing * 0.22);

    brush.save();
    brush.globalAlpha = visible * (0.50 + light * 0.25);
    this.stem(rootX, rootY, x, y, radius, shoot, palette);
    brush.translate(x, y);
    brush.rotate(plant.turn + sway / (unit * 0.4));
    if (light > 0.015) this.halo(radius, light, palette.glow);

    const texture = this.textures[plant.palette];
    const spread = 0.13 + opening * 0.87;
    for (let petal = 0; petal < plant.petals; petal++) {
      const turn = (petal / plant.petals - 0.5) * Math.PI * 2 * spread;
      const width = radius * (0.67 + opening * 0.52);
      const height = radius * (0.82 + opening * 0.26 + Math.sin(petal * 3.8) * 0.12);
      brush.save();
      brush.rotate(turn);
      brush.globalAlpha = visible * (0.35 + opening * 0.20 + light * 0.32);
      const scale = 1 + breathing * 0.1;
      brush.drawImage(texture, -width * scale / 2, -height * scale, width * scale, height * scale);
      brush.restore();
    }

    if (opening > 0.35) {
      brush.globalAlpha = visible * gardenEase((opening - 0.35) / 0.5) * (0.50 + light * 0.38);
      const core = brush.createRadialGradient(0, 0, 0, 0, 0, radius * 0.18);
      core.addColorStop(0, palette.edge);
      core.addColorStop(0.4, `${palette.body}ed`);
      core.addColorStop(1, `${palette.shade}00`);
      brush.fillStyle = core;
      brush.beginPath();
      brush.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
      brush.fill();
    }
    brush.restore();
  }

  stem(rootX, rootY, x, y, radius, shoot, palette) {
    const brush = this.brush;
    const stalk = brush.createLinearGradient(rootX, rootY, x, y);
    stalk.addColorStop(0, '#27192100');
    stalk.addColorStop(0.45, '#7649517d');
    stalk.addColorStop(1, `${palette.edge}a3`);
    brush.lineWidth = Math.max(1, radius * 0.026);
    brush.strokeStyle = stalk;
    brush.beginPath();
    brush.moveTo(rootX, rootY);
    brush.bezierCurveTo(rootX - radius * 0.55, rootY - (rootY - y) * 0.42, x + radius * 0.26, y + (rootY - y) * 0.22, x, y);
    brush.stroke();

    const leafSize = radius * gardenEase((shoot - 0.3) / 0.55);
    if (leafSize <= 0.1) return;
    for (const [level, side] of [[0.38, -1], [0.57, 1]]) {
      const leafX = rootX + (x - rootX) * level;
      const leafY = rootY + (y - rootY) * level;
      const tint = brush.createLinearGradient(leafX, leafY, leafX + leafSize * side, leafY - leafSize * 0.65);
      tint.addColorStop(0, '#5e354e15');
      tint.addColorStop(1, `${palette.body}75`);
      brush.beginPath();
      brush.moveTo(leafX, leafY);
      brush.quadraticCurveTo(leafX + leafSize * side * 0.28, leafY - leafSize * 0.7, leafX + leafSize * side, leafY - leafSize * 0.65);
      brush.quadraticCurveTo(leafX + leafSize * side * 0.64, leafY - leafSize * 0.15, leafX, leafY);
      brush.fillStyle = tint;
      brush.fill();
    }
  }

  halo(radius, light, color) {
    const brush = this.brush;
    const spread = radius * (1.05 + light * 0.35);
    brush.save();
    brush.globalAlpha *= light * 0.5;
    const glow = brush.createRadialGradient(0, 0, 0, 0, 0, spread);
    glow.addColorStop(0, `${color}d4`);
    glow.addColorStop(0.44, `${color}64`);
    glow.addColorStop(1, `${color}00`);
    brush.fillStyle = glow;
    brush.fillRect(-spread, -spread, spread * 2, spread * 2);
    brush.restore();
  }
}
