// A short message at the bottom of the screen. Any component can call useToast()('Saved!').
import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('');
  const [shown, setShown] = useState(false);
  const timer = useRef();
  // useCallback keeps the same function between renders, so it is safe to use inside effects.
  const toast = useCallback((m) => {
    setMsg(m); setShown(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(false), 2600);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className={'toast' + (shown ? ' show' : '')} role="status">{msg}</div>
    </ToastContext.Provider>
  );
}
