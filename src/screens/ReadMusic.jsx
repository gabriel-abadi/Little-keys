// Read music tab: who's playing, then the note game or songs on the staff.
import { usePlayers } from '../hooks/usePlayers.js';
import { PlayerPicker } from '../components/PlayerPicker.jsx';
import { Seg } from '../components/Seg.jsx';
import { NoteGame } from './NoteGame.jsx';
import { SongList, SongReader } from './ReadSongs.jsx';

export function ReadMusic({ songs, read, setRead }) {
  const pl = usePlayers();
  const { cur, player, updatePlayer } = pl;
  const set = (k) => (v) => setRead({ ...read, [k]: v });
  const song = read.mode === 'song' && read.songId ? songs.find((s) => s.id === read.songId) : null;
  const common = { player, clef: read.clef, names: read.names, anyOct: read.anyOct, marks: read.marks };

  return (
    <section className="band read">
      <PlayerPicker {...pl} />
      <Seg label="What to practise" value={read.mode} onChange={set('mode')} options={[['game', '🎯 Note game'], ['song', '🎵 Songs']]} />
      <Seg label="Clef" value={read.clef} onChange={set('clef')}
        options={[['treble', 'Treble · right hand'], ['bass', 'Bass · left hand'], ['both', 'Both']]} />

      {read.mode === 'game' ? (
        <NoteGame key={read.clef + cur} {...common} updatePlayer={updatePlayer} />
      ) : song ? (
        <SongReader key={song.id + read.clef + cur} {...common} song={song} onBack={() => set('songId')(null)}
          onBest={(stars) => updatePlayer((p) => ({ ...p, songs: { ...p.songs, [song.id]: stars } }))} />
      ) : (
        <SongList songs={songs} player={player} names={read.names} marks={read.marks} onOpen={set('songId')} />
      )}

      <div className="opts">
        <label><input type="checkbox" checked={read.names} onChange={(e) => set('names')(e.target.checked)} /> Show note names</label>
        <label><input type="checkbox" checked={read.anyOct} onChange={(e) => set('anyOct')(e.target.checked)} /> Any octave counts</label>
        <label><input type="checkbox" checked={read.marks} onChange={(e) => set('marks')(e.target.checked)} /> Show landmarks (C = thumb)</label>
      </div>
    </section>
  );
}
