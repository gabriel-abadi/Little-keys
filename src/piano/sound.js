import { inApp, NativeMidi } from './native.js';

/* In the Android app, sound is played natively (AudioTrack) or from small generated WAV clips
   instead of Web Audio, because Web Audio freezes some devices (Amazon Fire tablets). */
const wavCache = {};
function wavUrl(midi, dur) {
  const key = midi + '_' + dur;
  if (wavCache[key]) return wavCache[key];
  const sr = 22050, n = Math.floor(sr * (dur + 0.4)), f = 440 * 2 ** ((midi - 69) / 12);
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  const k = Math.log(1000) / n;
  for (let i = 0; i < n; i++) {
    const t = i / sr, ph = (f * t) % 1, tri = 4 * Math.abs(ph - 0.5) - 1, env = Math.min(1, i / 220) * Math.exp(-k * i);
    v.setInt16(44 + i * 2, Math.round((tri * 0.85 + 0.15 * Math.sin(4 * Math.PI * f * t)) * env * 0.6 * 32767), true);
  }
  return (wavCache[key] = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
}

function wavTone(midi, dur, when) {
  const go = () => {
    try { const p = new Audio(wavUrl(midi, Math.round(dur * 20) / 20)).play(); if (p && p.catch) p.catch(() => {}); } catch { /* no sound is fine */ }
  };
  when > 0 ? setTimeout(go, when * 1000) : go();
}

let ac;
/** Play one note. dur and when are in seconds. */
export function tone(midi, dur = 0.5, when = 0) {
  if (inApp) {
    if (NativeMidi) {
      const go = () => NativeMidi.tone({ midi, dur }).catch(() => {});
      when > 0 ? setTimeout(go, when * 1000) : go();
    } else wavTone(midi, dur, when);
    return;
  }
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(), o2 = ac.createOscillator(), g2 = ac.createGain();
    const f = 440 * 2 ** ((midi - 69) / 12);
    o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g2.gain.value = 0.15;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.4);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(ac.destination);
    o.start(t); o2.start(t); o.stop(t + dur + 0.5); o2.stop(t + dur + 0.5);
  } catch { /* no sound is fine */ }
}

/** The little "well done" tune. */
export const ding = () => [0, 4, 7, 12].forEach((d, i) => tone(72 + d, 0.25, i * 0.12));
