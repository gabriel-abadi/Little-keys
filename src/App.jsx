// The whole app: top bar, then one screen at a time.
// State that must survive switching screens lives here and is passed down as props.
import { useState } from 'react';
import { parse } from './music/notes.js';
import { BUILTIN } from './music/songs.js';
import { scaleNotes, scaleTitle } from './music/scales.js';
import { usePiano } from './piano/usePiano.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { useToast } from './components/Toast.jsx';
import { Library } from './screens/Library.jsx';
import { Play } from './screens/Play.jsx';
import { Editor } from './screens/Editor.jsx';
import { ReadMusic } from './screens/ReadMusic.jsx';
import { Drums } from './screens/Drums.jsx';

export default function App() {
  const toast = useToast();
  const piano = usePiano();
  const [view, setView] = useState('lib'); // 'lib' | 'play' | 'edit' | 'read' | 'drums'
  const [custom, setCustom] = useLocalStorage('lk-songs', [], () => toast('Couldn’t save on this device'));
  const [playing, setPlaying] = useState(null); // { key, title, notes }
  const [editId, setEditId] = useState(null);
  const [scale, setScale] = useState({ type: '5maj', hand: 'R' });
  const [playOpts, setPlayOpts] = useState({ anyOct: true, names: true, snd: true });
  const [read, setRead] = useState({ mode: 'game', clef: 'treble', songId: null, names: true, anyOct: true, marks: false });

  const [drum, setDrum] = useState({ tab: 'ex', exId: null, hints: true });

  const songs = [...BUILTIN, ...custom];
  const go = (v) => { setView(v); window.scrollTo(0, 0); };

  function playSong(s) {
    const notes = parse(s.notes).notes;
    if (!notes.length) { toast('This song has no notes yet'); return; }
    setPlaying({ key: s.id + Date.now(), title: s.name, notes });
    go('play');
  }
  function playScale(tonic) {
    setPlaying({ key: 'scale' + Date.now(), title: scaleTitle(scale.type, tonic, scale.hand), notes: scaleNotes(scale.type, tonic, scale.hand) });
    go('play');
  }
  function openEditor(id) { setEditId(id); go('edit'); }
  function saveSong(name, notes) {
    if (editId) setCustom(custom.map((s) => (s.id === editId ? { ...s, name, notes } : s)));
    else setCustom([...custom, { id: 'c' + Date.now(), name, notes }]);
    go('lib');
    toast('Saved “' + name + '”');
  }
  function deleteSong() {
    setCustom(custom.filter((s) => s.id !== editId));
    go('lib');
    toast('Song deleted');
  }

  return (
    <>
      <header>
        <h1>Little <span>Keys</span></h1>
        <nav className="tabs" aria-label="Sections">
          <button type="button" className={view !== 'read' && view !== 'drums' ? 'on' : ''} onClick={() => go('lib')}>🎈 Play</button>
          <button type="button" className={view === 'read' ? 'on' : ''} onClick={() => go('read')}>🎼 Read music</button>
          <button type="button" className={view === 'drums' ? 'on' : ''} onClick={() => go('drums')}>🥁 Drums</button>
        </nav>
        <div className="row">
          <span className="mstat" aria-live="polite">{piano.status}</span>
          <button type="button" className={'midi' + (piano.connected ? ' on' : '')} onClick={piano.connect}>
            {/* Drums connect the same way as the piano (USB MIDI), so only the words change. */}
            {view === 'drums'
              ? (piano.connected ? '🥁 Drums connected' : '🥁 Connect drums')
              : (piano.connected ? '🎹 Piano connected' : '🎹 Connect piano')}
          </button>
        </div>
      </header>

      {view === 'lib' && <Library songs={songs} scale={scale} setScale={setScale} onPlay={playSong} onEdit={openEditor} onScale={playScale} />}
      {view === 'play' && playing && (
        // key: a new song starts a fresh Play screen (score back to zero).
        <Play key={playing.key} title={playing.title} notes={playing.notes} opts={playOpts} setOpts={setPlayOpts} onBack={() => go('lib')} />
      )}
      {view === 'edit' && (
        <Editor key={editId || 'new'} song={custom.find((s) => s.id === editId)} onSave={saveSong} onDelete={deleteSong} onBack={() => go('lib')} />
      )}
      {view === 'read' && <ReadMusic songs={songs} read={read} setRead={setRead} />}
      {view === 'drums' && <Drums drum={drum} setDrum={setDrum} />}
    </>
  );
}
