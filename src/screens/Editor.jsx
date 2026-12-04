// Make or change a song. Notes are typed as text, for example "C D E- G3".
import { useEffect, useRef, useState } from 'react';
import { parse } from '../music/notes.js';
import { tone } from '../piano/sound.js';
import { useDemo, useTimers } from '../hooks/useTimers.js';

export function Editor({ song, onSave, onDelete, onBack }) {
  const [name, setName] = useState(song ? song.name : '');
  const [text, setText] = useState(song ? song.notes : '');
  const [err, setErr] = useState('');
  const [sure, setSure] = useState(false);
  const sureTimer = useTimers();
  const demo = useDemo(tone);
  const nameBox = useRef(null);
  useEffect(() => nameBox.current.focus(), []);

  function check(t = text) {
    const p = parse(t);
    setErr(p.bad.length ? 'I don’t understand: ' + p.bad.slice(0, 6).join(' ') : p.notes.length ? '' : 'Add some notes first.');
    return p.bad.length || !p.notes.length ? null : p;
  }
  const save = () => { if (check()) onSave(name.trim() || 'My song', text.trim()); };
  const del = () => {
    if (sure) { onDelete(); return; }
    setSure(true);
    sureTimer.later(() => setSure(false), 3000);
  };

  return (
    <section className="band">
      <div className="ed">
        <div className="row">
          <button type="button" onClick={onBack}>← Songs</button>
          <h2 style={{ margin: 0 }}>{song ? 'Edit song' : 'New song'}</h2>
        </div>
        <input ref={nameBox} value={name} onChange={(e) => setName(e.target.value)} placeholder="Song name" maxLength={40} aria-label="Song name" />
        <textarea value={text} placeholder="C C G G A A G-" aria-label="Notes" spellCheck={false}
          onChange={(e) => { setText(e.target.value); if (err) check(e.target.value); }} />
        <div className="err">{err}</div>
        <div className="row">
          <button className="pri" type="button" onClick={save}>Save song</button>
          <button type="button" onClick={() => { const p = check(); if (p) demo.play(p.notes); }}>▶ Listen</button>
          {song && <button type="button" onClick={del}>{sure ? 'Tap again to delete' : 'Delete'}</button>}
        </div>
        <div className="help">
          Type notes with spaces between them: <code>C D E F G</code>.<br />
          Sharps: <code>F#</code> · flats: <code>Bb</code> · higher or lower: <code>C5</code>, <code>G3</code> (plain letters are around middle C).<br />
          Long note: add a dash, <code>G-</code>. Fingers are added automatically; to choose one yourself, add it after a slash: <code>C/1</code>. Use <code>|</code> or new lines to split phrases; they’re ignored when playing.
        </div>
      </div>
    </section>
  );
}
