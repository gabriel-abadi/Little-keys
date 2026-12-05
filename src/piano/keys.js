// A tiny "radio station" for piano keys. The piano (USB) and the on-screen keyboards
// broadcast here, and whichever screen is open listens with useNoteInput().
import { useEffect, useRef } from 'react';

const listeners = new Set();

export function pressKey(midi) {
  for (const fn of listeners) fn(midi);
}

/** Call onNote(midi) for every key pressed while this component is on screen. */
export function useNoteInput(onNote) {
  // Keep the latest callback in a ref, so we subscribe once but always call fresh code.
  const ref = useRef(onNote);
  useEffect(() => { ref.current = onNote; });
  useEffect(() => {
    const fn = (m) => ref.current(m);
    listeners.add(fn);
    return () => listeners.delete(fn); // clean up when the screen closes
  }, []);
}
