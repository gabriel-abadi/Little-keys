// Drums: the drums of a kit, which pad sends which MIDI note, and the practice exercises.
// Plain JS, no React.

/*
 * Each drum has a place on the drum staff. pos counts steps up from the bottom line
 * (0 = bottom line, 1 = first space, 2 = second line ... 8 = top line).
 * head 'x' = cymbals and hi-hat are written with an x instead of a round note.
 */
export const DRUMS = [
  { id: 'cr', code: 'Cr', name: 'Crash', pos: 10, head: 'x', col: '#f2a20c' },
  { id: 'hh', code: 'HH', name: 'Hi-hat', pos: 9, head: 'x', col: '#e8b100' },
  { id: 'rd', code: 'Rd', name: 'Ride', pos: 8, head: 'x', col: '#c98a00' },
  { id: 't1', code: 'T1', name: 'High tom', pos: 7, col: '#3fa7f5' },
  { id: 't2', code: 'T2', name: 'Mid tom', pos: 6, col: '#5b7cf7' },
  { id: 'sn', code: 'S', name: 'Snare', pos: 5, col: '#ff5c8a' },
  { id: 'ft', code: 'FT', name: 'Floor tom', pos: 3, col: '#8a5cf5' },
  { id: 'k', code: 'K', name: 'Kick', pos: 1, col: '#2fbf71' },
  { id: 'hp', code: 'HP', name: 'Hi-hat pedal', pos: -1, head: 'x', col: '#a08a3c' },
];
export const DRUM = Object.fromEntries(DRUMS.map((d) => [d.id, d]));
const BY_CODE = Object.fromEntries(DRUMS.map((d) => [d.code, d.id]));

/*
 * General MIDI drum notes: most kits send these. Several notes can mean the same drum
 * (snare head and rim, hi-hat open and closed, crash 1 and 2...).
 * The user can change any of these on the "Set up pads" screen; their changes are saved
 * under 'lk-drum-map' and win over this list.
 */
export const GM = {
  35: 'k', 36: 'k',
  37: 'sn', 38: 'sn', 39: 'sn', 40: 'sn',
  42: 'hh', 46: 'hh', 22: 'hh', 26: 'hh',
  44: 'hp',
  48: 't1', 50: 't1',
  45: 't2', 47: 't2',
  41: 'ft', 43: 'ft', 58: 'ft',
  49: 'cr', 52: 'cr', 55: 'cr', 57: 'cr',
  51: 'rd', 53: 'rd', 59: 'rd',
};

/** Which drum a MIDI note is, using the user's changes first. Returns a drum id or undefined. */
export const drumOf = (midi, map) => (map && map[midi]) || GM[midi];

/*
 * Exercises are written as text so they are easy to read and add to:
 *   S/R      snare, right hand ("/R" is the sticking shown under the note)
 *   HH+K     hi-hat and kick together
 *   gS/l     a grace note (small note just before the next one, for flams and drags)
 * unit: how long each note is, in 16ths (1 = sixteenth, 2 = eighth, 4 = quarter).
 * Every exercise is one bar of 4/4, played twice.
 */
const x4 = (s) => [s, s, s, s].join(' ');

export const EXERCISES = [
  // Rudiments: hands only, on the snare.
  { id: 'single', group: 'rud', name: 'Single stroke roll', unit: 2, notes: x4('S/R S/L'),
    tip: 'Alternate hands: right, left, right, left.' },
  { id: 'double', group: 'rud', name: 'Double stroke roll', unit: 2, notes: 'S/R S/R S/L S/L S/R S/R S/L S/L',
    tip: 'Two hits with each hand: right right, left left.' },
  { id: 'single16', group: 'rud', name: 'Single strokes – 16ths', unit: 1, notes: x4('S/R S/L S/R S/L'),
    tip: 'Same as the single stroke roll, twice as many notes. Keep it even.' },
  { id: 'para', group: 'rud', name: 'Paradiddle', unit: 1, notes: 'S/R S/L S/R S/R S/L S/R S/L S/L '.repeat(2).trim(),
    tip: 'Para-did-dle: R L R R, then L R L L.' },
  { id: 'flam', group: 'rud', name: 'Flam', unit: 4, notes: 'gS/l S/R gS/r S/L gS/l S/R gS/r S/L',
    tip: 'A soft little note just before the loud one, with the other hand. Hit the snare twice, very close.' },
  { id: 'drag', group: 'rud', name: 'Drag', unit: 4, notes: 'gS/l gS/l S/R gS/r gS/r S/L gS/l gS/l S/R gS/r gS/r S/L',
    tip: 'Two quick soft notes with one hand, then a loud one with the other.' },
  { id: 'toms', group: 'rud', name: 'Around the toms', unit: 1, notes: 'S/R S/L S/R S/L T1/R T1/L T1/R T1/L T2/R T2/L T2/R T2/L FT/R FT/L FT/R FT/L',
    tip: 'Single strokes, moving from the snare to the floor tom.' },

  // Independence: hands and feet doing different things.
  { id: 'hh8', group: 'ind', name: 'Hi-hat eighths', unit: 2, notes: x4('HH/R HH/R'),
    tip: 'Steady eighth notes on the closed hi-hat with your right hand.' },
  { id: 'hhk', group: 'ind', name: 'Hi-hat + kick on 1 and 3', unit: 2, notes: 'HH+K HH HH HH HH+K HH HH HH',
    tip: 'Kick with your right foot together with the hi-hat on beats 1 and 3.' },
  { id: 'rock', group: 'ind', name: 'First rock beat', unit: 2, notes: 'HH+K HH HH+S HH HH+K HH HH+S HH',
    tip: 'Add the snare with your left hand on beats 2 and 4.' },
  { id: 'rock2', group: 'ind', name: 'Rock beat, extra kick', unit: 2, notes: 'HH+K HH HH+S HH HH+K HH+K HH+S HH',
    tip: 'One more kick on the "and" of beat 3.' },
  { id: 'foot', group: 'ind', name: 'Ride and hi-hat foot', unit: 2, notes: 'Rd+K Rd Rd+S+HP Rd Rd+K Rd Rd+S+HP Rd',
    tip: 'Right hand on the ride. Close the hi-hat with your left foot on 2 and 4.' },
];
export const GROUPS = [['rud', 'Rudiments'], ['ind', 'Independence']];

/**
 * Turns an exercise's text into steps: [{ drums: ['hh','k'], stick: 'R', grace: false, t }]
 * t = start time in 16ths (grace notes share the time of the note after them).
 */
export function parseExercise(ex) {
  const steps = [];
  let t = 0;
  for (const tok of ex.notes.split(/\s+/)) {
    const grace = tok.startsWith('g');
    const [ds, stick = ''] = (grace ? tok.slice(1) : tok).split('/');
    steps.push({ drums: ds.split('+').map((c) => BY_CODE[c]), stick, grace, t });
    if (!grace) t += ex.unit;
  }
  return steps;
}
