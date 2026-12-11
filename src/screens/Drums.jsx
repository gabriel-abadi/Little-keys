// Drums tab: rudiments and independence exercises on a drum staff, and pad set-up.
// The e-drum kit connects like the piano (USB MIDI): each pad sends a note number,
// and drumOf() turns that number into a drum.
import { useMemo, useRef, useState } from 'react';
import { DRUM, DRUMS, EXERCISES, GM, GROUPS, drumOf, parseExercise } from '../music/drums.js';
import { useNoteInput } from '../piano/keys.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { usePlayers } from '../hooks/usePlayers.js';
import { useTimers } from '../hooks/useTimers.js';
import { useToast } from '../components/Toast.jsx';
import { PlayerPicker } from '../components/PlayerPicker.jsx';
import { Seg } from '../components/Seg.jsx';
import { Done } from '../components/Done.jsx';
import { DrumStaff } from '../components/DrumStaff.jsx';

const REPS = 2; // each exercise bar is played this many times
const PRAISE = ['Great drumming!', 'Rock star!', 'Nice and steady!'];

export function Drums({ drum, setDrum }) {
  const pl = usePlayers();
  const { cur, player, updatePlayer } = pl;
  // The user's own pad changes: { midiNote: drumId }. Saved on this device.
  const [map, setMap] = useLocalStorage('lk-drum-map', {});
  const set = (k) => (v) => setDrum({ ...drum, [k]: v });
  const ex = drum.exId && EXERCISES.find((e) => e.id === drum.exId);
  const best = player.drums || {};

  return (
    <section className="band read">
      <PlayerPicker {...pl} />
      <Seg label="Drums" value={drum.tab} onChange={set('tab')} options={[['ex', '🥁 Exercises'], ['pads', '⚙️ Set up pads']]} />

      {drum.tab === 'pads' ? (
        <PadSetup map={map} setMap={setMap} />
      ) : ex ? (
        <DrumExercise key={ex.id + cur} ex={ex} map={map} hints={drum.hints} onBack={() => set('exId')(null)}
          onBest={(stars) => updatePlayer((p) => ({ ...p, drums: { ...p.drums, [ex.id]: Math.max(stars, (p.drums || {})[ex.id] || 0) } }))} />
      ) : (
        <ExerciseList best={best} onOpen={set('exId')} />
      )}

      {drum.tab === 'ex' && (
        <div className="opts">
          <label><input type="checkbox" checked={drum.hints} onChange={(e) => set('hints')(e.target.checked)} /> Light up the next drum</label>
        </div>
      )}
    </section>
  );
}

/** The exercise cards, plus a key showing where each drum is written on the staff. */
function ExerciseList({ best, onOpen }) {
  // The drum key: every drum once, labelled with its short name under the staff.
  const key = DRUMS.map((d, i) => ({ drums: [d.id], stick: d.code, grace: false, t: i * 1.75 }));
  return (
    <>
      {GROUPS.map(([g, title]) => (
        <div key={g}>
          <h2 style={{ marginTop: 10 }}>{title}</h2>
          <div className="grid">
            {EXERCISES.filter((e) => e.group === g).map((e) => {
              const s = best[e.id] || 0;
              return (
                <button key={e.id} type="button" className="song" onClick={() => onOpen(e.id)}>
                  <b>{e.name}</b>
                  <small>{e.tip}</small>
                  <span className="streak">{'★'.repeat(s)}<span className="off">{'★'.repeat(3 - s)}</span></span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <h2 style={{ marginTop: 18 }}>Drum key</h2>
      <p className="hint">Where each drum sits on the staff. Cymbals and the hi-hat are written with an ✕.</p>
      <div className="staffbox"><DrumStaff steps={key} unit={4} cur={-1} /></div>
      <p className="hint">{DRUMS.map((d) => d.code + ' = ' + d.name).join(' · ')}</p>
    </>
  );
}

/** One exercise: read the next note on the staff and hit that drum (it waits for you). */
function DrumExercise({ ex, map, hints, onBest, onBack }) {
  const bar = useMemo(() => parseExercise(ex), [ex]);
  const used = useMemo(() => new Set(bar.flatMap((s) => s.drums)), [bar]);
  const total = bar.length * REPS;
  const timers = useTimers();
  const fresh = () => ({ i: 0, got: [], wrong: 0, flash: null, praise: PRAISE[Math.floor(Math.random() * PRAISE.length)] });
  const [st, setStState] = useState(fresh);
  // Two pads can be hit at the same moment (kick + hi-hat), so keep the newest state in a ref too.
  const live = useRef(st);
  const setSt = (s) => { live.current = s; setStState(s); };

  function hit(d) {
    const s = live.current;
    if (!d || s.i >= total) return;
    const step = bar[s.i % bar.length];
    let next;
    if (step.drums.includes(d)) {
      if (s.got.includes(d)) return; // same drum twice for one note: ignore the extra hit
      const got = [...s.got, d];
      next = got.length === step.drums.length ? { ...s, i: s.i + 1, got: [] } : { ...s, got };
      next.flash = { d, ok: true };
    } else if (d === 'hp' && !used.has('hp')) {
      return; // a hi-hat pedal "chick" doesn't count when the exercise doesn't use it
    } else {
      next = { ...s, wrong: s.wrong + 1, flash: { d, ok: false } };
    }
    setSt(next);
    timers.later(() => { if (live.current.flash === next.flash) setSt({ ...live.current, flash: null }); }, 250);
    if (next.i === total && s.i < total) onBest(next.wrong === 0 ? 3 : next.wrong <= 3 ? 2 : 1);
  }
  useNoteInput((m) => hit(drumOf(m, map)));

  if (st.i >= total) {
    const stars = st.wrong === 0 ? 3 : st.wrong <= 3 ? 2 : 1;
    return <Done stars={stars} message={st.praise} detail={st.wrong ? st.wrong + ' wrong hits' : 'No wrong hits!'}
      onAgain={() => setSt(fresh())} onMore={onBack} moreLabel="More exercises" />;
  }

  const step = bar[st.i % bar.length];
  const need = step.drums.filter((d) => !st.got.includes(d));
  return (
    <>
      <div className="ptop">
        <h2>{ex.name}</h2>
        <button type="button" onClick={onBack}>← Exercises</button>
      </div>
      <p className="hint">{ex.tip}</p>
      <div className="staffbox">
        <p className="rstat">Time {Math.floor(st.i / bar.length) + 1} of {REPS} · {st.wrong} wrong</p>
        <DrumStaff steps={bar} unit={ex.unit} cur={st.i % bar.length} />
        <p className="rmsg" aria-live="polite">
          {st.flash && !st.flash.ok ? 'Not that one – look where the note sits.'
            : hints ? 'Hit: ' + need.map((d) => DRUM[d].name).join(' + ') + (step.stick ? ' (' + step.stick.toUpperCase() + ')' : '')
              : 'Read the note and hit that drum.'}
        </p>
      </div>
      <Pads ids={DRUMS.filter((d) => used.has(d.id)).map((d) => d.id)} lit={hints ? need : []} flash={st.flash} onHit={hit} />
    </>
  );
}

/** On-screen drum pads: tap them to practise without the kit. They also flash when a real pad is hit. */
function Pads({ ids, lit = [], flash, onHit }) {
  return (
    <div className="pads">
      {ids.map((id) => {
        const d = DRUM[id];
        const fl = flash && flash.d === id ? (flash.ok ? ' hitok' : ' hitbad') : '';
        return (
          <button key={id} type="button" className={'pad' + (lit.includes(id) ? ' lit' : '') + fl}
            style={{ '--c': d.col }} onPointerDown={(e) => { e.preventDefault(); onHit(id); }}>
            {d.name}
          </button>
        );
      })}
    </div>
  );
}

/** Pad set-up: hit a pad to see which drum the app thinks it is, and fix it if it's wrong. */
function PadSetup({ map, setMap }) {
  const toast = useToast();
  const [listen, setListen] = useState(null); // drum id waiting for a pad hit
  const [last, setLast] = useState(null);     // { midi, d } for the last pad hit

  useNoteInput((m) => {
    if (listen) {
      setMap((old) => ({ ...old, [m]: listen }));
      toast('That pad is now ' + DRUM[listen].name);
      setLast({ midi: m, d: listen });
      setListen(null);
      return;
    }
    setLast({ midi: m, d: drumOf(m, map) });
  });

  // Every note number that currently means this drum.
  const notesFor = (id) => {
    const all = new Set([...Object.keys(GM), ...Object.keys(map)].map(Number));
    return [...all].filter((n) => drumOf(n, map) === id).sort((a, b) => a - b);
  };

  return (
    <div className="staffbox">
      <ol className="help steps">
        <li>Plug the drum module into the phone with the USB cable and turn it on.</li>
        <li>Tap <b>🥁 Connect drums</b> at the top.</li>
        <li>Hit each pad. Its name lights up below.</li>
        <li>Wrong name? Tap <b>Set</b> next to the right drum, then hit the pad again.</li>
      </ol>
      <p className="rmsg" aria-live="polite">
        {listen ? 'Hit the ' + DRUM[listen].name + ' pad now…'
          : last ? (last.d ? DRUM[last.d].name : 'Unknown pad – tap Set on the right drum, then hit it again') + ' (note ' + last.midi + ')'
            : 'Hit a pad to test it.'}
      </p>
      <div className="padlist">
        {DRUMS.map((d) => (
          <div key={d.id} className={'padrow' + (last && last.d === d.id ? ' lit' : '')} style={{ '--c': d.col }}>
            <b>{d.name}</b>
            <small>notes {notesFor(d.id).join(', ')}</small>
            <button type="button" className={listen === d.id ? 'pri' : ''} onClick={() => setListen(listen === d.id ? null : d.id)}>
              {listen === d.id ? 'Waiting…' : 'Set'}
            </button>
          </div>
        ))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" onClick={() => { setMap({}); setLast(null); toast('Pads back to the standard setup'); }}>Reset to standard</button>
      </div>
    </div>
  );
}
