// The start screen: pick a song, make a song, or practise a scale.
import { COL, parse } from '../music/notes.js';
import { SCALE_TYPES, TONICS, modeOf, pretty } from '../music/scales.js';
import { Seg } from '../components/Seg.jsx';

export function Library({ songs, scale, setScale, onPlay, onEdit, onScale }) {
  return (
    <section className="band">
      <h2>Pick a song</h2>
      <p className="hint">Plug the piano into the phone with a USB‑C cable, tap “Connect piano”, then pick a song. You can also tap the keys on screen.</p>
      <div className="grid">
        {songs.map((s) => {
          const n = parse(s.notes).notes, mine = s.id[0] === 'c';
          return (
            <button key={s.id} className="song" type="button" onClick={() => onPlay(s)}>
              <b>{s.name}</b>
              <span className="dots">{n.slice(0, 14).map((x, i) => <i key={i} style={{ background: COL[x.letter] }} />)}</span>
              <small>
                {n.length} notes{mine && ' · yours'}
                {mine && <span style={{ textDecoration: 'underline' }} onClick={(e) => { e.stopPropagation(); onEdit(s.id); }}> · ✏️ edit</span>}
              </small>
            </button>
          );
        })}
        <button className="song new" type="button" onClick={() => onEdit(null)}>＋ Make a song</button>
      </div>

      <h2 style={{ marginTop: 32 }}>Practise scales</h2>
      <p className="hint">Pick a scale and a hand, then tap a key to start. Full scales go one octave up and back down with standard fingering.</p>
      <Seg label="Scale type" options={SCALE_TYPES} value={scale.type} onChange={(type) => setScale({ ...scale, type })} />
      <Seg label="Hand" options={[['R', '✋ Right hand'], ['L', '🤚 Left hand']]} value={scale.hand} onChange={(hand) => setScale({ ...scale, hand })} />
      <div className="keys">
        {TONICS[modeOf(scale.type)].map((t) => (
          <button key={t} type="button" style={{ background: COL[t[0]] }} onClick={() => onScale(t)}>{pretty(t)}</button>
        ))}
      </div>
    </section>
  );
}
