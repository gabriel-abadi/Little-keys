// Draws one bar of drum music as SVG: percussion clef, 4/4, notes with stems up,
// beams over each beat, and the sticking (R / L) under each note.
import { DRUM } from '../music/drums.js';

const S = 10;            // gap between staff lines
const T = 50;            // y of the top staff line
const CW = 56;           // room for the clef and time signature
const H = 134;
const yOf = (pos) => T + ((8 - pos) * S) / 2; // pos 0 = bottom line, 8 = top line
const STICK_Y = 124;

/** A round note head, or an x for cymbals. small = grace note. */
function Head({ x, pos, head, col, small }) {
  const y = yOf(pos), k = small ? 0.65 : 1;
  const ledger = pos >= 10 ? <line x1={x - 11 * k} x2={x + 11 * k} y1={yOf(10)} y2={yOf(10)} className="sl" /> : null;
  if (head === 'x') {
    const r = 4.6 * k;
    return <>{ledger}<path d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}`} stroke={col} strokeWidth="2" /></>;
  }
  return <>{ledger}<ellipse cx={x} cy={y} rx={6.4 * k} ry={4.7 * k} transform={`rotate(-20 ${x} ${y})`} fill={col} /></>;
}

/**
 * steps: from parseExercise(). unit: note length in 16ths. cur: index of the step to play now.
 * okCol: colour for the current step (green right after a correct hit).
 */
export function DrumStaff({ steps, unit, cur, okCol }) {
  // Width of one 16th: tighter when there are many notes, so the bar fits a phone screen.
  const COLW = unit === 1 ? 20 : 26;
  // Grace notes at the very start need room before the first note.
  let lead = 0;
  while (steps[lead] && steps[lead].grace) lead++;
  const start = CW + 14 + lead * 13;
  const width = start + 16 * COLW - 6;

  // Work out where each note goes. Grace notes sit just left of the note they belong to.
  const xs = steps.map((s) => start + s.t * COLW);
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i].grace) xs[i] = xs[i + 1] - 13;
  }
  const lowest = (s) => Math.max(...s.drums.map((d) => yOf(DRUM[d].pos)));   // y of the bottom head
  const highest = (s) => Math.min(...s.drums.map((d) => yOf(DRUM[d].pos)));  // y of the top head

  // Beams: main notes shorter than a quarter are joined in groups of one beat (4 sixteenths).
  const beats = {};
  steps.forEach((s, i) => { if (!s.grace && unit < 4) (beats[Math.floor(s.t / 4)] ||= []).push(i); });
  const stemTop = steps.map((s) => highest(s) - 30);
  Object.values(beats).forEach((g) => {
    const top = Math.min(...g.map((i) => highest(steps[i]) - 28));
    g.forEach((i) => { stemTop[i] = top; });
  });
  const beamCount = unit === 1 ? 2 : unit === 2 ? 1 : 0;

  const colOf = (i) => (i === cur ? okCol || 'var(--acc)' : 'currentColor');

  return (
    <svg viewBox={`0 0 ${width} ${H}`} className="staff" role="img" aria-label="Drum music">
      {cur >= 0 && cur < steps.length && <rect x={xs[cur] - 15} y="4" width="30" height={H - 8} rx="12" fill="var(--acc)" opacity=".13" />}
      {[0, 1, 2, 3, 4].map((k) => <line key={k} x1="0" x2={width} y1={T + k * S} y2={T + k * S} className="sl" />)}
      {/* Percussion clef: two thick bars. Then the time signature. */}
      <rect x="8" y={T + 10} width="4" height="20" fill="currentColor" />
      <rect x="16" y={T + 10} width="4" height="20" fill="currentColor" />
      <text x="36" y={T + 18} fontSize="22" fontWeight="700" textAnchor="middle" fill="currentColor">4</text>
      <text x="36" y={T + 38} fontSize="22" fontWeight="700" textAnchor="middle" fill="currentColor">4</text>
      <line x1={width - 1} x2={width - 1} y1={T} y2={T + 40} className="sl" strokeWidth="2" />

      {steps.map((s, i) => {
        const x = xs[i], col = colOf(i);
        const done = i < cur;
        if (s.grace) {
          const y = highest(s), sx = x + 3.8;
          return (
            <g key={i} opacity={done ? 0.35 : 1}>
              {s.drums.map((d) => <Head key={d} x={x} pos={DRUM[d].pos} head={DRUM[d].head} col={col} small />)}
              <line x1={sx} x2={sx} y1={y} y2={y - 20} stroke={col} strokeWidth="1.2" />
              <path d={`M${sx} ${y - 20} q5 4 6 10`} fill="none" stroke={col} strokeWidth="1.2" />
              <line x1={sx - 4} x2={sx + 5} y1={y - 8} y2={y - 15} stroke={col} strokeWidth="1.2" />
              <text x={x} y={STICK_Y} textAnchor="middle" fontSize="12" fill="var(--soft)">{s.stick}</text>
            </g>
          );
        }
        const sx = x + 5.6;
        return (
          <g key={i} opacity={done ? 0.35 : 1}>
            {s.drums.map((d) => <Head key={d} x={x} pos={DRUM[d].pos} head={DRUM[d].head} col={col} />)}
            <line x1={sx} x2={sx} y1={lowest(s) - 1} y2={stemTop[i]} stroke={col} strokeWidth="1.6" />
            <text x={x} y={STICK_Y} textAnchor="middle" fontSize="16" fontWeight="600" fill="var(--soft)">{s.stick}</text>
          </g>
        );
      })}

      {/* The beams, drawn after the notes so they join the stem tops. */}
      {Object.values(beats).map((g) => {
        if (g.length < 2) return null;
        const x1 = xs[g[0]] + 5.6, x2 = xs[g[g.length - 1]] + 5.6, y = stemTop[g[0]];
        return [...Array(beamCount)].map((_, b) => (
          <rect key={g[0] + '-' + b} x={x1} y={y + b * 7} width={x2 - x1 + 0.8} height="4.5" fill="currentColor" />
        ));
      })}
    </svg>
  );
}
