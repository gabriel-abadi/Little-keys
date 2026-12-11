// Draws notes on a music staff as SVG.
// wi = white-key index (octave*7 + C..B), so each step up is one line or space.
import { COL } from '../music/notes.js';

const S = 10;          // gap between staff lines
export const CW = 46;  // room for the clef at the start of a line

function geo(clef) {
  if (clef === 'both') return { H: 250, st: [{ T: 40, bot: 30, c: 'treble' }, { T: 130, bot: 18, c: 'bass' }], lab: 240 };
  return { H: 165, st: [clef === 'bass' ? { T: 45, bot: 18, c: 'bass' } : { T: 45, bot: 30, c: 'treble' }], lab: 155 };
}
const yOf = (st, wi) => st.T + ((st.bot + 8 - wi) * S) / 2;

export function restChunks(b) {
  const c = [];
  while (b >= 1) { const v = b >= 4 ? 4 : b >= 2 ? 2 : 1; c.push(v); b -= v; }
  return c;
}

function Note({ n, x, st, col }) {
  const y = yOf(st, n.wi), mid = st.T + 20, len = n.len || 1, hollow = len >= 2;
  const ledger = [];
  if (n.wi < st.bot - 1) for (let w = st.bot - 2; w >= n.wi; w -= 2) ledger.push(w);
  if (n.wi > st.bot + 9) for (let w = st.bot + 10; w <= n.wi; w += 2) ledger.push(w);
  return (
    <>
      {ledger.map((w) => <line key={w} x1={x - 11} x2={x + 11} y1={yOf(st, w)} y2={yOf(st, w)} className="sl" />)}
      {/[♯♭]/.test(n.label) && <text x={x - 19} y={y + 5} fontSize="17" fill={col}>{n.label.includes('♯') ? '♯' : '♭'}</text>}
      <ellipse cx={x} cy={y} rx="6.4" ry="4.7" transform={`rotate(-20 ${x} ${y})`} fill={hollow ? 'none' : col} stroke={col} strokeWidth={hollow ? 2.2 : 1} />
      {len < 4 && (y > mid
        ? <line x1={x + 5.6} x2={x + 5.6} y1={y - 2} y2={y - 34} stroke={col} strokeWidth="1.6" />
        : <line x1={x - 5.6} x2={x - 5.6} y1={y + 2} y2={y + 34} stroke={col} strokeWidth="1.6" />)}
      {len === 3 && <circle cx={x + 11} cy={(n.wi - st.bot) % 2 ? y : y - 4} r="2" fill={col} />}
    </>
  );
}

function Rest({ v, x, st }) {
  const m = st.T + 20;
  if (v === 4) return <rect x={x - 6} y={m - 10} width="12" height="5" fill="currentColor" />;
  if (v === 2) return <rect x={x - 6} y={m - 5} width="12" height="5" fill="currentColor" />;
  return <path d={`M${x - 3} ${m - 15} l6 7 l-5 6 l6 7 q-8 -4 -4 7`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />;
}

// Landmark notes: middle C (under the thumb of either hand), G on the treble's 2nd line,
// and F on the bass's 4th line. Each is drawn as a faint coloured line with a small letter by the clef.
const MID_C = 28, TREBLE_G = 32, BASS_F = 24; // wi of C4, G4, F3
export const SHOW_BASS_F = true;

function Landmarks({ st, width }) {
  const line = st.c === 'treble' ? TREBLE_G : SHOW_BASS_F ? BASS_F : null;
  const cy = yOf(st, MID_C);
  return (
    <g className="lmark">
      {line != null && (
        <>
          <line x1={CW - 4} x2={width} y1={yOf(st, line)} y2={yOf(st, line)} stroke={COL[line === TREBLE_G ? 'G' : 'F']} strokeWidth="3.5" opacity=".35" />
          <text x={CW - 6} y={yOf(st, line) + 4} textAnchor="end" fontSize="11" fontWeight="700" fill={COL[line === TREBLE_G ? 'G' : 'F']}>{line === TREBLE_G ? 'G' : 'F'}</text>
        </>
      )}
      {/* Middle C: a short ledger line just after the clef, with a small "C" next to it. */}
      <line x1={CW - 30} x2={CW - 14} y1={cy} y2={cy} stroke={COL.C} strokeWidth="2.5" opacity=".6" />
      <text x={CW - 12} y={cy + 4} fontSize="11" fontWeight="700" fill={COL.C}>C</text>
    </g>
  );
}

/**
 * One line of music.
 * items: [{n, i, x, w, sti?} | {rest, x, w}], cur: index of the note to play now.
 * names: show note names, hint: show the name of the current note, okCol: colour the current note,
 * marks: show the landmark notes (see Landmarks).
 */
export function Staff({ items, clef, width, cur, names, hint, okCol, marks }) {
  const g = geo(clef);
  return (
    <svg viewBox={`0 0 ${width} ${g.H}`} className="staff" role="img" aria-label="Music staff">
      {items.map((it, k) => {
        const n = it.n;
        if (!n || it.i !== cur) return null;
        const cx = CW + it.x + it.w / 2;
        return <rect key={'bg' + k} x={cx - 17} y="2" width="34" height={g.H - 4} rx="12" fill={COL[n.letter]} opacity=".13" />;
      })}
      {g.st.map((st) => (
        <g key={st.c}>
          {marks && <Landmarks st={st} width={width} />}
          {[0, 1, 2, 3, 4].map((k) => <line key={k} x1="0" x2={width} y1={st.T + k * S} y2={st.T + k * S} className="sl" />)}
          {st.c === 'treble'
            ? <text className="clef" x="3" y={yOf(st, st.bot + 2)} fontSize="40" fill="currentColor">𝄞</text>
            : <text className="clef" x="3" y={yOf(st, st.bot + 6)} fontSize="40" fill="currentColor">𝄢</text>}
        </g>
      ))}
      {g.st.length > 1 && <line x1="0.8" x2="0.8" y1={g.st[0].T} y2={g.st[1].T + 40} className="sl" strokeWidth="2" />}
      {items.map((it, k) => {
        if (it.rest) return restChunks(it.rest).map((v, j) => <Rest key={k + '-' + j} v={v} x={CW + it.x + 12 + 24 * j} st={g.st[0]} />);
        const n = it.n, cx = CW + it.x + it.w / 2;
        const st = g.st[it.sti != null ? it.sti : g.st.length > 1 && n.midi < 60 ? 1 : 0];
        const now = it.i === cur, done = it.i < cur;
        const col = okCol && now ? okCol : now ? COL[n.letter] : 'currentColor';
        return (
          <g key={k} opacity={done ? 0.35 : 1}>
            <Note n={n} x={cx} st={st} col={col} />
            {(names || (now && hint)) && <text x={cx} y={g.lab} textAnchor="middle" fontSize="16" fontWeight="600" fill={COL[n.letter]}>{n.label}</text>}
          </g>
        );
      })}
    </svg>
  );
}
