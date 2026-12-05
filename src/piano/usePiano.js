// Connecting the real piano: the Android app's own USB link, or Web MIDI in Chrome.
import { useRef, useState } from 'react';
import { NAMES } from '../music/notes.js';
import { inApp, NativeMidi } from './native.js';
import { pressKey } from './keys.js';
import { useToast } from '../components/Toast.jsx';

export function usePiano() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [names, setNames] = useState([]);
  // Values that change often but don't need a re-render live in a ref.
  const r = useRef({ count: 0, last: '', queued: false, pend: [], rs: 0, mb: [], nativeOn: false, busy: null, statusText: '' });

  const say = (t) => { r.current.statusText = t; setStatus(t); };
  const showConn = (list) => { setNames(list); say(list.length ? 'Found: ' + list.join(', ') : ''); };

  function note(s0, n, v) {
    const s = r.current;
    s.count++;
    if ((s0 & 0xf0) === 0x90 && v > 0) { s.last = NAMES[n % 12] + (Math.floor(n / 12) - 1); s.pend.push(n); }
    if (!s.queued) {
      s.queued = true;
      requestAnimationFrame(() => {
        s.queued = false;
        const q = s.pend; s.pend = [];
        q.forEach(pressKey);
        say((s.last ? 'Last key: ' + s.last + ' · ' : '') + s.count + ' signals');
      });
    }
  }

  /* Parses raw MIDI bytes, including several messages in one packet and running status. */
  function bytes(d) {
    const s = r.current;
    for (const x of d) {
      if (x >= 0xf8) continue;
      if (x >= 0x80) { s.rs = x >= 0xf0 ? 0 : x; s.mb = []; continue; }
      if (!s.rs) continue;
      s.mb.push(x);
      const need = (s.rs & 0xf0) === 0xc0 || (s.rs & 0xf0) === 0xd0 ? 1 : 2;
      if (s.mb.length === need) { note(s.rs, s.mb[0], s.mb[1] || 0); s.mb = []; }
    }
  }

  async function connectNative() {
    const s = r.current;
    say('Connecting (app v0.5)…');
    try {
      if (!s.nativeOn) {
        await NativeMidi.addListener('midi', (e) => bytes(e.data || []));
        await NativeMidi.addListener('status', (e) => say(e.text || ''));
        await NativeMidi.addListener('devices', (res) => {
          if (!res.done) { showConn(res.names || []); return; }
          clearTimeout(s.busy); s.busy = null;
          const msg = s.statusText;
          showConn(res.names || []);
          if (!res.count && msg) say(msg);
          toast(res.count ? 'Piano connected! Play a key.' : 'Piano not connected – see the message under the button.');
        });
        s.nativeOn = true;
      }
      clearTimeout(s.busy);
      s.busy = setTimeout(() => say('Still waiting. Last step: ' + s.statusText), 25000);
      await NativeMidi.connect();
    } catch (e) {
      say('Error: ' + ((e && (e.code || e.message)) || 'unknown'));
      toast('Couldn’t reach the piano.');
    }
  }

  function wire(access) {
    const list = [];
    for (const inp of access.inputs.values()) { inp.onmidimessage = (e) => bytes(e.data); list.push(inp.name || 'piano'); }
    showConn(list);
    return list.length;
  }

  async function connect() {
    if (NativeMidi) { connectNative(); return; }
    if (inApp) { say('App piano link didn’t load (v0.5).'); return; }
    if (!navigator.requestMIDIAccess) {
      say('This browser has no piano support (no Web MIDI).');
      toast('This browser can’t talk to the piano. Use Chrome on Android.');
      return;
    }
    say('Connecting (browser)…');
    const slow = setTimeout(() => say('No answer from the browser after 5 seconds.'), 5000);
    try {
      const a = await navigator.requestMIDIAccess();
      clearTimeout(slow);
      a.onstatechange = () => wire(a);
      toast(wire(a) ? 'Piano connected! Play a key.' : 'No piano found – check the cable and that the piano is on.');
    } catch (e) {
      clearTimeout(slow);
      say('Error: ' + ((e && e.name) || 'unknown'));
      toast('Couldn’t reach the piano (' + ((e && e.name) || 'error') + '). Tap Connect again and allow access.');
    }
  }

  return { status, connected: names.length > 0, connect };
}
