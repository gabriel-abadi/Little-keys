// Timers that are cancelled automatically when the screen closes, so no sound plays
// for a screen that is gone.
import { useCallback, useEffect, useRef, useState } from 'react';

export function useTimers() {
  const ids = useRef([]);
  const [busy, setBusy] = useState(false);
  const clear = useCallback(() => { ids.current.forEach(clearTimeout); ids.current = []; setBusy(false); }, []);
  const later = useCallback((fn, ms) => { setBusy(true); ids.current.push(setTimeout(fn, ms)); }, []);
  useEffect(() => clear, [clear]);
  return { busy, later, clear };
}

/** Plays a list of notes one after another. onEach(note, index) runs as each note sounds. */
export function useDemo(tone) {
  const { busy, later, clear } = useTimers();
  const play = useCallback((list, { beat = 0.45, onEach, onEnd, startIndex = 0 } = {}) => {
    clear();
    let t = 0;
    list.forEach((n, k) => {
      const i = startIndex + k, d = (n.len || 1) * beat;
      later(() => { tone(n.midi, d * 0.9); onEach && onEach(n, i); }, t * 1000);
      const nx = list[k + 1];
      t += nx && typeof n.t === 'number' && typeof nx.t === 'number' ? (nx.t - n.t) * beat : d;
    });
    later(() => { clear(); onEnd && onEnd(); }, t * 1000 + 100);
  }, [clear, later, tone]);
  return { playing: busy, play, stop: clear };
}
