// Play a song: note bubbles at the top, the next key glows, wrong keys shake.
import { useEffect, useRef, useState } from 'react';
import { COL, matches, starsFor } from '../music/notes.js';
import { ding, tone } from '../piano/sound.js';
import { pressKey, useNoteInput } from '../piano/keys.js';
import { useDemo } from '../hooks/useTimers.js';
import { Keyboard } from '../components/Keyboard.jsx';
import { Done } from '../components/Done.jsx';

export function Play({ title, notes, opts, setOpts, onBack }) {
  const [pos, setPos] = useState(0);
  const [miss, setMiss] = useState(0);
  // The piano can send two keys in the same instant, before React re-renders.
  // This ref always holds the up-to-date position, so the second key is checked against the right note.
  const live = useRef({ pos: 0, miss: 0 });
  const kb = useRef(null);
  const demo = useDemo(tone);
  const finished = pos >= notes.length;

  // The keyboard covers at least C3–B5 and grows to fit the song.
  const min = Math.min(...notes.map((n) => n.midi)), max = Math.max(...notes.map((n) => n.midi));
  const lo = Math.min(48, Math.floor(min / 12) * 12), hi = Math.max(83, Math.floor(max / 12) * 12 + 11);

  useEffect(() => { if (finished && opts.snd) ding(); }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  useNoteInput((m) => {
    const s = live.current;
    if (s.pos >= notes.length || demo.playing) return;
    const want = notes[s.pos].midi;
    if (matches(m, want, opts.anyOct)) { kb.current.flash(want, 'hitok'); setPos(++s.pos); }
    else { setMiss(++s.miss); kb.current.flash(m, 'hitbad'); }
  });

  const restart = () => { demo.stop(); live.current = { pos: 0, miss: 0 }; setPos(0); setMiss(0); };
  const listen = () => {
    if (demo.playing) { demo.stop(); return; }
    const from = finished ? 0 : pos;
    if (finished) restart();
    demo.play(notes.slice(from), { onEach: (n) => kb.current && kb.current.flash(n.midi, 'hitok') });
  };
  const n = notes[pos];
  const stars = starsFor(miss, notes.length);

  return (
    <section className="band">
      <div className="ptop">
        <button type="button" onClick={onBack}>← Songs</button>
        <h2>{title}</h2>
        <div className="row">
          <button type="button" onClick={listen}>{demo.playing ? '■ Stop' : '▶ Listen'}</button>
          <button type="button" onClick={restart}>↺ Again</button>
        </div>
      </div>
      <div className="bar"><i style={{ width: (pos / notes.length) * 100 + '%' }} /></div>
      {finished ? (
        <Done stars={stars} message={['Nice try – play it again!', 'Great playing!', 'Perfect! Superstar!'][stars - 1]}
          detail={`${notes.length} notes · ${miss} oops`} onAgain={restart} onMore={onBack} />
      ) : (
        <div className="lane" aria-live="polite">
          {notes.slice(pos, pos + 8).map((x, i) => (
            <div key={pos + i} className={'bub' + (i ? '' : ' now') + (x.len > 1 ? ' long' : '')} style={{ background: COL[x.letter], color: COL[x.letter] }}>
              <span className="bl">{x.label}<small>{x.f}</small></span>
            </div>
          ))}
        </div>
      )}
      <p className="fhint">The small number is the finger to use: 1 thumb, 2 pointer, 3 middle, 4 ring, 5 little finger.</p>
      <Keyboard ref={kb} lo={lo} hi={hi} showNames={opts.names}
        target={n ? { midi: n.midi, color: COL[n.letter], finger: n.f } : null}
        onPress={(m) => { if (opts.snd) tone(m, 0.4); pressKey(m); }} />
      <div className="opts">
        {[['anyOct', 'Any octave counts'], ['names', 'Show letters on keys'], ['snd', 'Sound for on‑screen keys']].map(([k, text]) => (
          <label key={k}><input type="checkbox" checked={opts[k]} onChange={(e) => setOpts({ ...opts, [k]: e.target.checked })} /> {text}</label>
        ))}
      </div>
    </section>
  );
}
