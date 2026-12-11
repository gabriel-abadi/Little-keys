// Songs on the staff: the coloured note is the one to play next.
import { useEffect, useMemo, useRef, useState } from 'react';
import { matches, parse, starsFor } from '../music/notes.js';
import { ding, tone } from '../piano/sound.js';
import { pressKey, useNoteInput } from '../piano/keys.js';
import { useDemo } from '../hooks/useTimers.js';
import { useWidth } from '../hooks/useWidth.js';
import { Keyboard, THUMB } from '../components/Keyboard.jsx';
import { Done } from '../components/Done.jsx';
import { CW, Staff, restChunks } from '../components/Staff.jsx';

const onPress = (m) => { tone(m, 0.4); pressKey(m); };

export function SongList({ songs, player, names, marks, onOpen }) {
  return (
    <>
      <p className="hint">Pick a song to read from the staff. The coloured note is the one to play.</p>
      <div className="grid">
        {songs.map((s) => {
          const st = player.songs[s.id] || 0;
          return (
            <button key={s.id} className="song" type="button" onClick={() => onOpen(s.id)}>
              <b>{s.name}</b>
              <small>{st ? <span style={{ color: '#ffc53d' }}>{'★'.repeat(st)}</span> : 'Not played yet'}</small>
            </button>
          );
        })}
      </div>
      <Keyboard lo={48} hi={84} scrollTo={60} className="rkb" showNames={names} marks={marks ? THUMB : null} onPress={onPress} />
    </>
  );
}

/* Notes and rests in order. Rests come from gaps in the note start times (t), when a song has them. */
function songItems(ns) {
  const out = [];
  let beat = 0;
  ns.forEach((n, i) => {
    const t = typeof n.t === 'number' ? n.t : beat;
    if (t > beat + 0.01) out.push({ rest: Math.round(t - beat) });
    out.push({ n, i });
    beat = t + (n.len || 1);
  });
  for (const it of out) it.w = it.rest ? 24 * restChunks(it.rest).length : 30 + 8 * Math.min(3, (it.n.len || 1) - 1) + (/[♯♭]/.test(it.n.label) ? 10 : 0);
  return out;
}
/* Split the items into lines that fit the screen width. */
function packLines(items, W) {
  const res = [], avail = W - CW - 8;
  let line = [], x = 0;
  for (const it of items) {
    if (x + it.w > avail && line.length) { res.push(line); line = []; x = 0; }
    line.push({ ...it, x });
    x += it.w;
  }
  if (line.length) res.push(line);
  return res;
}

export function SongReader({ song, player, clef, names, anyOct, marks, onBack, onBest }) {
  // useMemo: only re-read the song text when the song changes, not on every key press.
  const notes = useMemo(() => parse(song.notes).notes, [song.notes]);
  const items = useMemo(() => songItems(notes), [notes]);
  const [pos, setPos] = useState(0);
  const [miss, setMiss] = useState(0);
  const [missAt, setMissAt] = useState(-1); // note where the last wrong key was pressed
  const [hl, setHl] = useState(null); // note being played by "Listen"
  const live = useRef({ pos: 0, miss: 0 }); // up-to-date even when two keys arrive at once (see Play.jsx)
  const kb = useRef(null);
  const box = useRef(null);
  const demo = useDemo(tone);
  const width = useWidth(box);
  const finished = pos >= notes.length && hl == null;
  const stars = starsFor(miss, notes.length || 1);

  useEffect(() => {
    if (!finished || !notes.length) return;
    if (stars > (player.songs[song.id] || 0)) onBest(stars);
    ding();
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  useNoteInput((m) => {
    const s = live.current;
    if (s.pos >= notes.length || demo.playing) return;
    const want = notes[s.pos].midi;
    if (matches(m, want, anyOct)) { kb.current.flash(m, 'hitok'); setPos(++s.pos); }
    else { setMiss(++s.miss); setMissAt(s.pos); kb.current.flash(m, 'hitbad'); }
  });

  const at = hl != null ? hl : pos;
  // Landmarks: always when ticked, otherwise while stuck on a note after a wrong key.
  const showMarks = marks || (missAt === pos && hl == null);
  const W = Math.max(250, Math.round((width || 340) / 1.25));
  const lines = packLines(items, W);
  const curLine = Math.max(0, lines.findIndex((ln) => ln.some((it) => it.i === at)));

  // Scroll so the line being read stays on screen.
  const lineEls = useRef([]);
  useEffect(() => {
    const el = lineEls.current[curLine];
    if (el && pos > 0 && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [curLine]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => { live.current = { pos: 0, miss: 0 }; setPos(0); setMiss(0); setMissAt(-1); };
  const again = () => { demo.stop(); setHl(null); reset(); };
  const listen = () => {
    if (demo.playing) { demo.stop(); setHl(null); return; }
    let from = pos;
    if (pos >= notes.length) { from = 0; reset(); }
    demo.play(notes.slice(from), { beat: 0.5, startIndex: from, onEach: (n, i) => setHl(i), onEnd: () => setHl(null) });
  };

  const mn = Math.min(...notes.map((n) => n.midi)), mx = Math.max(...notes.map((n) => n.midi));
  const lo = Math.min(48, Math.floor(mn / 12) * 12), hi = Math.max(lo + 35, Math.floor(mx / 12) * 12 + 11);

  return (
    <>
      <div className="ptop">
        <button type="button" onClick={() => { demo.stop(); onBack(); }}>← Songs</button>
        <h2>{song.name}</h2>
        <div className="row">
          <button type="button" onClick={listen}>{demo.playing ? '■ Stop' : '▶ Listen'}</button>
          <button type="button" onClick={again}>↺ Again</button>
        </div>
      </div>
      <div className="lines" ref={box}>
        {finished ? (
          <Done stars={stars} message={['Nice try – read it again!', 'Great reading!', 'Perfect reading!'][stars - 1]}
            detail={`${player.name} · ${notes.length} notes · ${miss} oops`} onAgain={again} onMore={onBack} />
        ) : lines.map((ln, k) => (
          <div key={k} className={'ln' + (k === curLine ? ' cur' : '')} ref={(el) => (lineEls.current[k] = el)}>
            <Staff items={ln} clef={clef} width={W} cur={at} names={names} marks={showMarks} />
          </div>
        ))}
      </div>
      <Keyboard ref={kb} lo={lo} hi={hi} scrollTo={60} className="rkb" showNames={names} marks={showMarks ? THUMB : null} onPress={onPress} />
    </>
  );
}
