// Note game: one note on the staff, find it on the piano. New notes are added level by level.
import { useEffect, useRef, useState } from 'react';
import { matches, parse } from '../music/notes.js';
import { tone } from '../piano/sound.js';
import { pressKey, useNoteInput } from '../piano/keys.js';
import { useTimers } from '../hooks/useTimers.js';
import { useToast } from '../components/Toast.jsx';
import { Keyboard, THUMB } from '../components/Keyboard.jsx';
import { CW, Staff } from '../components/Staff.jsx';

const LV = {
  treble: [['C4', 'D4', 'E4'], ['F4', 'G4'], ['A4', 'B4', 'C5'], ['D5', 'E5', 'F5', 'G5'], ['B3', 'A3', 'A5']],
  bass: [['C4', 'B3', 'A3'], ['G3', 'F3'], ['E3', 'D3', 'C3'], ['B2', 'A2', 'G2', 'F2'], ['D4', 'E4', 'E2']],
};
const NEED = 8; // right answers in a row to reach the next level
const PRAISE = ['Yes!', 'Great!', 'Well read!', 'Super!'];

const statsOf = (player, c) => player.game[c] || { lvl: 0, streak: 0, read: 0 };
// Notes from every level so far; the newest level's notes appear twice as often.
function pool(c, l) {
  const p = [];
  LV[c].slice(0, l + 1).forEach((g, k) => g.forEach((x) => { p.push(x); if (k === l && l > 0) p.push(x); }));
  return p;
}
function pick(player, clef, prevX) {
  const c = clef === 'both' ? (Math.random() < 0.5 ? 'treble' : 'bass') : clef;
  const p = pool(c, statsOf(player, c).lvl);
  let x;
  do { x = p[Math.floor(Math.random() * p.length)]; } while (p.length > 1 && x === prevX);
  return { c, x, n: parse(x).notes[0], wrong: 0, ok: false, praise: PRAISE[Math.floor(Math.random() * 4)] };
}

export function NoteGame({ player, updatePlayer, clef, names, anyOct, marks }) {
  const toast = useToast();
  const kb = useRef(null);
  const timers = useTimers();
  // The timer below runs after React has saved the new level, so it reads the latest player from a ref.
  const latest = useRef(player);
  useEffect(() => { latest.current = player; });
  const [game, setGameState] = useState(() => pick(player, clef, null));
  // Two keys can arrive at once (see Play.jsx), so keep the current question in a ref as well.
  const live = useRef(game);
  const setGame = (gm) => { live.current = gm; setGameState(gm); };

  const g = statsOf(player, game.c), max = LV[game.c].length;

  useNoteInput((m) => {
    const game = live.current;
    if (game.ok) return;
    const s = { ...statsOf(latest.current, game.c) };
    if (matches(m, game.n.midi, anyOct)) {
      kb.current.flash(m, 'hitok');
      if (!game.wrong) { s.streak++; s.read++; }
      if (s.streak >= NEED && s.lvl + 1 < LV[game.c].length) {
        s.lvl++; s.streak = 0;
        toast('New notes: ' + LV[game.c][s.lvl].map((x) => x.replace(/\d/, '')).join(' '));
      }
      setGame({ ...game, ok: true });
      timers.later(() => setGame(pick(latest.current, clef, game.x)), 700);
    } else {
      kb.current.flash(m, 'hitbad');
      s.streak = 0;
      setGame({ ...game, wrong: game.wrong + 1 });
    }
    latest.current = { ...latest.current, game: { ...latest.current.game, [game.c]: s } };
    updatePlayer((p) => ({ ...p, game: { ...p.game, [game.c]: s } }));
  });

  const W = 200;
  const item = { n: game.n, i: 0, x: 0, w: W - CW, sti: clef === 'both' ? (game.c === 'treble' ? 0 : 1) : 0 };
  const lvlTxt = clef === 'both' ? `${game.c === 'treble' ? 'Treble' : 'Bass'} level ${g.lvl + 1} of ${max}` : `Level ${g.lvl + 1} of ${max}`;
  const st = Math.min(g.streak, NEED);
  const lo = clef === 'treble' ? 57 : 36, hi = clef === 'bass' ? 64 : 84;
  // Landmarks: always when ticked, otherwise only after a wrong key, to help find the note.
  const showMarks = marks || game.wrong > 0;

  return (
    <>
      <div className="staffbox">
        <p className="rstat">
          {player.name} · {lvlTxt} · {g.read} notes read
          {g.lvl + 1 < max && <> · <span className="streak">{'★'.repeat(st)}<span className="off">{'★'.repeat(NEED - st)}</span></span></>}
        </p>
        <Staff items={[item]} clef={clef} width={W} cur={0} names={names} hint={game.wrong >= 2} okCol={game.ok ? '#2fbf71' : null} marks={showMarks} />
        <p className="rmsg" aria-live="polite">
          {game.ok ? game.praise : game.wrong ? 'Try again – look at the line or space.' : 'Find this note on the piano.'}
        </p>
      </div>
      <Keyboard ref={kb} lo={lo} hi={hi} showNames={names} scrollTo={60} className="rkb" marks={showMarks ? THUMB : null}
        onPress={(m) => { tone(m, 0.4); pressKey(m); }} />
    </>
  );
}
