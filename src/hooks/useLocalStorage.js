// Like useState, but the value is also saved on this device (localStorage) and loaded next time.
import { useEffect, useState } from 'react';

export function useLocalStorage(key, initial, onError) {
  const [value, setValue] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v == null ? (typeof initial === 'function' ? initial() : initial) : v;
    } catch {
      return typeof initial === 'function' ? initial() : initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { onError && onError(); }
  }, [key, value]); // eslint-disable-line react-hooks/exhaustive-deps
  return [value, setValue];
}
