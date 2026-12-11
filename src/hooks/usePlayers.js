// The three players, saved on this device (localStorage 'lk-players' and 'lk-player').
// Shared by the Read music and Drums tabs, so each child keeps one name everywhere.
import { useLocalStorage } from './useLocalStorage.js';

export const ICONS = ['🐣', '🦊', '🦉'];
const freshPlayers = () => [1, 2, 3].map((i) => ({ name: 'Player ' + i, game: {}, songs: {} }));
const valid = (ps) => (Array.isArray(ps) && ps.length === 3 ? ps : freshPlayers());

export function usePlayers() {
  const [saved, setPlayers] = useLocalStorage('lk-players', freshPlayers);
  const players = valid(saved);
  const [curRaw, setCur] = useLocalStorage('lk-player', 0);
  const cur = Math.min(2, Math.max(0, +curRaw || 0));

  // Change the current player without editing the old object (React needs a new one to notice).
  // Passing a function to setPlayers means "start from the newest saved value", so quick updates don't overwrite each other.
  const updatePlayer = (fn) => setPlayers((ps) => valid(ps).map((p, i) => (i === cur ? fn(structuredClone(p)) : p)));
  return { players, cur, setCur, player: players[cur], updatePlayer };
}
