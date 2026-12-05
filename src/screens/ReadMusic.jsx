// Read music tab: who's playing, then the note game or songs on the staff.
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { Seg } from '../components/Seg.jsx';
import { NoteGame } from './NoteGame.jsx';
import { SongList, SongReader } from './ReadSongs.jsx';

const ICONS = ['🐣', '🦊', '🦉'];
const freshPlayers = () => [1, 2, 3].map((i) => ({ name: 'Player ' + i, game: {}, songs: {} }));

export function ReadMusic({ songs, read, setRead }) {
  const [saved, setPlayers] = useLocalStorage('lk-players', freshPlayers);
  const valid = (ps) => (Array.isArray(ps) && ps.length === 3 ? ps : freshPlayers());
  const players = valid(saved);
  const [curRaw, setCur] = useLocalStorage('lk-player', 0);
  const cur = Math.min(2, Math.max(0, +curRaw || 0));
  const player = players[cur];

  // Change the current player without editing the old object (React needs a new one to notice).
  // Passing a function to setPlayers means "start from the newest saved value", so quick updates don't overwrite each other.
  const updatePlayer = (fn) => setPlayers((ps) => valid(ps).map((p, i) => (i === cur ? fn(structuredClone(p)) : p)));
  const set = (k) => (v) => setRead({ ...read, [k]: v });
  const song = read.mode === 'song' && read.songId ? songs.find((s) => s.id === read.songId) : null;
  const common = { player, clef: read.clef, names: read.names, anyOct: read.anyOct };

  return (
    <section className="band read">
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="rlab">Who’s playing?</span>
        <Seg label="Player" style={{ margin: 0 }} value={cur} onChange={setCur}
          options={players.map((p, i) => [i, ICONS[i] + ' ' + p.name])} />
        <input key={cur} className="rpname" maxLength={16} aria-label="Player name" defaultValue={player.name}
          onChange={(e) => { const name = e.target.value.trim() || 'Player ' + (cur + 1); updatePlayer((p) => ({ ...p, name })); }} />
      </div>
      <Seg label="What to practise" value={read.mode} onChange={set('mode')} options={[['game', '🎯 Note game'], ['song', '🎵 Songs']]} />
      <Seg label="Clef" value={read.clef} onChange={set('clef')}
        options={[['treble', 'Treble · right hand'], ['bass', 'Bass · left hand'], ['both', 'Both']]} />

      {read.mode === 'game' ? (
        <NoteGame key={read.clef + cur} {...common} updatePlayer={updatePlayer} />
      ) : song ? (
        <SongReader key={song.id + read.clef + cur} {...common} song={song} onBack={() => set('songId')(null)}
          onBest={(stars) => updatePlayer((p) => ({ ...p, songs: { ...p.songs, [song.id]: stars } }))} />
      ) : (
        <SongList songs={songs} player={player} names={read.names} onOpen={set('songId')} />
      )}

      <div className="opts">
        <label><input type="checkbox" checked={read.names} onChange={(e) => set('names')(e.target.checked)} /> Show note names</label>
        <label><input type="checkbox" checked={read.anyOct} onChange={(e) => set('anyOct')(e.target.checked)} /> Any octave counts</label>
      </div>
    </section>
  );
}
