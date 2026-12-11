// The on-screen piano, used by both tabs.
// Props: lo/hi (lowest and highest key), target ({midi, color, finger} to glow),
// showNames, onPress(midi), scrollTo (key to centre when it first appears),
// marks ({midi: text} small badges on keys, e.g. a thumb on middle C).
// The parent can make a key blink green/red with ref.current.flash(midi, 'hitok' | 'hitbad').
import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { NAMES, isBlack } from '../music/notes.js';

// Badge for middle C: the thumb sits there, right thumb for treble, left thumb for bass.
export const THUMB = { 60: '👍' };

export function Keyboard({ lo, hi, target, showNames = true, onPress, scrollTo, marks, className = '', ref }) {
  const [flashes, setFlashes] = useState({});
  const timers = useRef({});
  const wrap = useRef(null);
  const keyEls = useRef({});

  useImperativeHandle(ref, () => ({
    flash(m, cls) {
      clearTimeout(timers.current[m]);
      setFlashes((f) => ({ ...f, [m]: cls }));
      timers.current[m] = setTimeout(() => setFlashes((f) => ({ ...f, [m]: null })), 280);
    },
  }), []);
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  const whites = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const ww = 100 / whites.length;

  // Keep the glowing key visible on small screens.
  useEffect(() => {
    const k = target && keyEls.current[target.midi], w = wrap.current;
    if (!k || !w) return;
    const x = k.offsetLeft;
    if (x < w.scrollLeft || x + k.offsetWidth > w.scrollLeft + w.clientWidth) w.scrollLeft = x - w.clientWidth / 2;
  }, [target?.midi]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const w = wrap.current, k = keyEls.current[scrollTo] || keyEls.current[lo];
    if (scrollTo != null && w && k) w.scrollLeft = k.offsetLeft - w.clientWidth / 2;
  }, [lo, hi, scrollTo]);

  const keys = [];
  for (let m = lo; m <= hi; m++) {
    const black = isBlack(m), on = target && target.midi === m;
    const style = black ? { left: `calc(${(whites.indexOf(m - 1) + 1) * ww}% - ${ww * 0.3}%)`, width: ww * 0.6 + '%' } : {};
    if (on) style['--c'] = target.color;
    const cls = ['k', black ? 'b' : 'w', on && 'target', flashes[m]].filter(Boolean).join(' ');
    keys.push(
      <div key={m} className={cls} style={style} ref={(el) => (keyEls.current[m] = el)}
        onPointerDown={(e) => { e.preventDefault(); onPress(m); }}>
        {!black && <span style={{ visibility: showNames ? 'visible' : 'hidden' }}>{NAMES[m % 12] + (m === 60 ? '•' : '')}</span>}
        {marks && marks[m] ? <i className="lm">{marks[m]}</i> : null}
        {on && target.finger ? <b className="fg">{target.finger}</b> : null}
      </div>,
    );
  }
  return (
    <div className="kbwrap" ref={wrap}>
      <div className={'kb ' + className} style={{ minWidth: whites.length * 36 + 'px' }}>{keys}</div>
    </div>
  );
}
