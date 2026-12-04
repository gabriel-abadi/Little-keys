// Plain music helpers: no React here, so they are easy to test and reuse.

/** One colour per note letter, used everywhere (bubbles, keys, staff). */
export const COL = { C: '#e5484d', D: '#f76b15', E: '#e2a400', F: '#2fbf71', G: '#12a5c9', A: '#3e63dd', B: '#8e4ec6' };
export const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const isBlack = (midi) => NAMES[midi % 12].includes('#');

/**
 * Turns song text like "C D E- F#/3 G3" into notes.
 * Each note: { midi, letter, label, len, wi (white-key index), f (finger) }.
 * Returns { notes, bad } where bad lists the words it could not read.
 */
export function parse(txt) {
  const out = [], bad = [];
  for (const t of txt.split(/[\s|,]+/).filter(Boolean)) {
    const m = t.match(/^([A-Ga-g])([#b]?)(\d)?(-*)(?:\/([1-5]))?$/);
    if (!m) { bad.push(t); continue; }
    const L = m[1].toUpperCase(), oct = m[3] ? +m[3] : 4;
    const midi = (oct + 1) * 12 + SEMI[L] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    if (midi < 21 || midi > 108) { bad.push(t); continue; }
    out.push({
      midi, letter: L,
      label: L + (m[2] === '#' ? '♯' : m[2] === 'b' ? '♭' : ''),
      len: 1 + m[4].length,
      wi: oct * 7 + 'CDEFGAB'.indexOf(L),
      fix: m[5] ? +m[5] : 0,
    });
  }
  finger(out);
  return { notes: out, bad };
}

/* Right-hand five-finger positions: group notes that fit within 5 white keys, thumb on the lowest. */
function finger(ns) {
  let i = 0;
  while (i < ns.length) {
    let lo = ns[i].wi, hi = lo, j = i;
    while (j < ns.length) {
      const a = Math.min(lo, ns[j].wi), b = Math.max(hi, ns[j].wi);
      if (b - a > 4) break;
      lo = a; hi = b; j++;
    }
    for (let k = i; k < j; k++) ns[k].f = ns[k].fix || ns[k].wi - lo + 1;
    i = j;
  }
}

/** "Mary" played with 2 wrong notes out of 26 -> 1, 2 or 3 stars. */
export function starsFor(miss, total) {
  const r = miss / total;
  return r <= 0.1 ? 3 : r <= 0.35 ? 2 : 1;
}

/** Does a pressed key match the note we want? */
export const matches = (pressed, want, anyOctave) => (anyOctave ? pressed % 12 === want % 12 : pressed === want);
