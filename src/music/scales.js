import { SEMI } from './notes.js';

const STEPS = { maj: [0, 2, 4, 5, 7, 9, 11, 12], nmin: [0, 2, 3, 5, 7, 8, 10, 12], hmin: [0, 2, 3, 5, 7, 8, 11, 12] };
export const TONICS = {
  maj: ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'],
  min: ['A', 'E', 'B', 'F#', 'C#', 'G#', 'Eb', 'Bb', 'F', 'C', 'G', 'D'],
};
export const SCALE_TYPES = [
  ['5maj', '5‑finger major'], ['5min', '5‑finger minor'], ['maj', 'Major'], ['nmin', 'Natural minor'], ['hmin', 'Harmonic minor'],
];
const STD = { R: '12312345', L: '54321321' };
const FG = {
  R: {
    maj: { B: '12312345', F: '12341234', 'F#': '23412312', Db: '23123412', Ab: '34123123', Eb: '31234123', Bb: '41231234' },
    min: { F: '12341234', 'F#': '34123123', 'C#': '34123123', 'G#': '34123123', Eb: '31234123', Bb: '21231234' },
  },
  L: {
    maj: { B: '43214321', 'F#': '43213214', Db: '32143213', Ab: '32143213', Eb: '32143213', Bb: '32143213' },
    min: { B: '43214321', 'F#': '43213214', 'C#': '32143213', 'G#': '32143213', Eb: '21432132', Bb: '21321432' },
  },
};

export const modeOf = (type) => (type === 'maj' || type === '5maj' ? 'maj' : 'min');
export const pretty = (tonic) => tonic.replace('#', '♯').replace('b', '♭');

function spell(ton, steps, oct) {
  const L0 = 'CDEFGAB'.indexOf(ton[0]), acc = ton[1] === '#' ? 1 : ton[1] === 'b' ? -1 : 0;
  const base = (oct + 1) * 12 + SEMI[ton[0]] + acc;
  return steps.map((st, i) => {
    const li = L0 + i, L = 'CDEFGAB'[li % 7], o = oct + Math.floor(li / 7), midi = base + st;
    const a = midi - ((o + 1) * 12 + SEMI[L]);
    return { midi, letter: L, label: L + { 2: '𝄪', 1: '♯', 0: '', '-1': '♭', '-2': '𝄫' }[a], len: 1, wi: o * 7 + (li % 7) };
  });
}

/** A scale one octave up and back down, with standard fingering. hand is 'R' or 'L'. */
export function scaleNotes(type, ton, hand) {
  const oct = hand === 'R' ? 4 : 3, five = type[0] === '5', mode = modeOf(type);
  const steps = five ? STEPS[mode === 'maj' ? 'maj' : 'nmin'].slice(0, 5) : STEPS[type];
  const up = spell(ton, steps, oct);
  const f = five ? (hand === 'R' ? '12345' : '54321') : FG[hand][mode][ton] || STD[hand];
  up.forEach((n, i) => (n.f = +f[i]));
  const down = up.slice(0, -1).reverse().map((n) => ({ ...n }));
  const all = [...up, ...down];
  all[all.length - 1].len = 2;
  return all;
}

export function scaleTitle(type, ton, hand) {
  const name = { '5maj': '5‑finger major', '5min': '5‑finger minor', maj: 'major', nmin: 'natural minor', hmin: 'harmonic minor' }[type];
  return `${pretty(ton)} ${name} · ${hand === 'R' ? 'right' : 'left'} hand`;
}
