// "Who's playing?": pick one of the three players and change their name.
import { Seg } from './Seg.jsx';
import { ICONS } from '../hooks/usePlayers.js';

export function PlayerPicker({ players, cur, setCur, player, updatePlayer }) {
  return (
    <div className="row" style={{ marginBottom: 10 }}>
      <span className="rlab">Who’s playing?</span>
      <Seg label="Player" style={{ margin: 0 }} value={cur} onChange={setCur}
        options={players.map((p, i) => [i, ICONS[i] + ' ' + p.name])} />
      <input key={cur} className="rpname" maxLength={16} aria-label="Player name" defaultValue={player.name}
        onChange={(e) => { const name = e.target.value.trim() || 'Player ' + (cur + 1); updatePlayer((p) => ({ ...p, name })); }} />
    </div>
  );
}
