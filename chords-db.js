/**
 * AuraTabs - Complete Guitar Chord Dictionary, Dynamic Voicing Engine & SVG Fretboard Renderer
 * Supports all standard chords, sharps/flats, barre chords, slash chords, and automatic fret windowing.
 */

const NOTES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTES_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Curated open & standard voicings (strings: E A D G B e; -1 = muted, 0 = open, >0 = absolute fret)
const GUITAR_CHORDS = {
  // A
  'A':      { frets: [-1, 0, 2, 2, 2, 0], fingers: ['x', '0', '1', '2', '3', '0'] },
  'Am':     { frets: [-1, 0, 2, 2, 1, 0], fingers: ['x', '0', '2', '3', '1', '0'] },
  'A7':     { frets: [-1, 0, 2, 0, 2, 0], fingers: ['x', '0', '2', '0', '3', '0'] },
  'Am7':    { frets: [-1, 0, 2, 0, 1, 0], fingers: ['x', '0', '2', '0', '1', '0'] },
  'Amaj7':  { frets: [-1, 0, 2, 1, 2, 0], fingers: ['x', '0', '2', '1', '3', '0'] },
  'Asus2':  { frets: [-1, 0, 2, 2, 0, 0], fingers: ['x', '0', '1', '2', '0', '0'] },
  'Asus4':  { frets: [-1, 0, 2, 2, 3, 0], fingers: ['x', '0', '1', '2', '3', '0'] },
  'A7sus4': { frets: [-1, 0, 2, 0, 3, 0], fingers: ['x', '0', '1', '0', '3', '0'] },
  'Aadd9':  { frets: [-1, 0, 2, 4, 2, 0], fingers: ['x', '0', '1', '4', '2', '0'] },
  'A5':     { frets: [-1, 0, 2, 2, -1, -1], fingers: ['x', '0', '1', '2', 'x', 'x'] },
  'A6':     { frets: [-1, 0, 2, 2, 2, 2], fingers: ['x', '0', '1', '1', '1', '1'] },
  'Am6':    { frets: [-1, 0, 2, 2, 1, 2], fingers: ['x', '0', '2', '3', '1', '4'] },
  'A9':     { frets: [-1, 0, 2, 4, 2, 3], fingers: ['x', '0', '1', '3', '1', '2'] },
  'Am9':    { frets: [-1, 0, 2, 4, 1, 3], fingers: ['x', '0', '2', '4', '1', '3'] },
  'Am/G':   { frets: [3, 0, 2, 2, 1, 0], fingers: ['4', '0', '2', '3', '1', '0'] },
  'A/C#':   { frets: [-1, 4, 2, 2, 2, 0], fingers: ['x', '3', '1', '1', '1', '0'] },

  // B
  'B':      { frets: [-1, 2, 4, 4, 4, 2], barres: [2], fingers: ['x', '1', '2', '3', '4', '1'] },
  'Bm':     { frets: [-1, 2, 4, 4, 3, 2], barres: [2], fingers: ['x', '1', '3', '4', '2', '1'] },
  'B7':     { frets: [-1, 2, 1, 2, 0, 2], fingers: ['x', '2', '1', '3', '0', '4'] },
  'Bm7':    { frets: [-1, 2, 4, 2, 3, 2], barres: [2], fingers: ['x', '1', '3', '1', '2', '1'] },
  'Bmaj7':  { frets: [-1, 2, 4, 3, 4, 2], barres: [2], fingers: ['x', '1', '3', '2', '4', '1'] },
  'Bsus2':  { frets: [-1, 2, 4, 4, 2, 2], barres: [2], fingers: ['x', '1', '3', '4', '1', '1'] },
  'Bsus4':  { frets: [-1, 2, 4, 4, 5, 2], barres: [2], fingers: ['x', '1', '2', '3', '4', '1'] },
  'B5':     { frets: [-1, 2, 4, 4, -1, -1], fingers: ['x', '1', '3', '4', 'x', 'x'] },
  'B/D#':   { frets: [-1, -1, 1, 4, 4, 2], fingers: ['x', 'x', '1', '3', '4', '2'] },

  // C
  'C':      { frets: [-1, 3, 2, 0, 1, 0], fingers: ['x', '3', '2', '0', '1', '0'] },
  'Cm':     { frets: [-1, 3, 5, 5, 4, 3], barres: [3], fingers: ['x', '1', '3', '4', '2', '1'] },
  'C7':     { frets: [-1, 3, 2, 3, 1, 0], fingers: ['x', '3', '2', '4', '1', '0'] },
  'Cm7':    { frets: [-1, 3, 5, 3, 4, 3], barres: [3], fingers: ['x', '1', '3', '1', '2', '1'] },
  'Cmaj7':  { frets: [-1, 3, 2, 0, 0, 0], fingers: ['x', '3', '2', '0', '0', '0'] },
  'Cadd9':  { frets: [-1, 3, 2, 0, 3, 3], fingers: ['x', '2', '1', '0', '3', '4'] },
  'Csus2':  { frets: [-1, 3, 0, 0, 1, 3], fingers: ['x', '2', '0', '0', '1', '4'] },
  'Csus4':  { frets: [-1, 3, 3, 0, 1, 1], fingers: ['x', '3', '4', '0', '1', '1'] },
  'C5':     { frets: [-1, 3, 5, 5, -1, -1], fingers: ['x', '1', '3', '4', 'x', 'x'] },
  'C/G':    { frets: [3, 3, 2, 0, 1, 0], fingers: ['3', '4', '2', '0', '1', '0'] },
  'C/B':    { frets: [-1, 2, 2, 0, 1, 0], fingers: ['x', '2', '3', '0', '1', '0'] },

  // D
  'D':      { frets: [-1, -1, 0, 2, 3, 2], fingers: ['x', 'x', '0', '1', '3', '2'] },
  'Dm':     { frets: [-1, -1, 0, 2, 3, 1], fingers: ['x', 'x', '0', '2', '3', '1'] },
  'D7':     { frets: [-1, -1, 0, 2, 1, 2], fingers: ['x', 'x', '0', '2', '1', '3'] },
  'Dm7':    { frets: [-1, -1, 0, 2, 1, 1], fingers: ['x', 'x', '0', '2', '1', '1'] },
  'Dmaj7':  { frets: [-1, -1, 0, 2, 2, 2], fingers: ['x', 'x', '0', '1', '1', '1'] },
  'Dsus2':  { frets: [-1, -1, 0, 2, 3, 0], fingers: ['x', 'x', '0', '1', '2', '0'] },
  'Dsus4':  { frets: [-1, -1, 0, 2, 3, 3], fingers: ['x', 'x', '0', '1', '2', '3'] },
  'Dadd9':  { frets: [-1, -1, 0, 2, 3, 0], fingers: ['x', 'x', '0', '1', '2', '0'] },
  'Daddb6': { frets: [-1, -1, 0, 3, 3, 2], fingers: ['x', 'x', '0', '2', '3', '1'] },
  'D6sus2': { frets: [-1, -1, 0, 4, 0, 0], fingers: ['x', 'x', '0', '3', '0', '0'] },
  'D5':     { frets: [-1, -1, 0, 2, 3, -1], fingers: ['x', 'x', '0', '1', '3', 'x'] },
  'D/F#':   { frets: [2, 0, 0, 2, 3, 2], fingers: ['1', '0', '0', '2', '4', '3'] },
  'Dm/C':   { frets: [-1, 3, 0, 2, 3, 1], fingers: ['x', '3', '0', '2', '4', '1'] },

  // E
  'E':      { frets: [0, 2, 2, 1, 0, 0], fingers: ['0', '2', '3', '1', '0', '0'] },
  'Em':     { frets: [0, 2, 2, 0, 0, 0], fingers: ['0', '2', '3', '0', '0', '0'] },
  'E7':     { frets: [0, 2, 0, 1, 0, 0], fingers: ['0', '2', '0', '1', '0', '0'] },
  'Em7':    { frets: [0, 2, 0, 0, 0, 0], fingers: ['0', '2', '0', '0', '0', '0'] },
  'Emaj7':  { frets: [0, 2, 1, 1, 0, 0], fingers: ['0', '3', '1', '2', '0', '0'] },
  'Esus4':  { frets: [0, 2, 2, 2, 0, 0], fingers: ['0', '2', '3', '4', '0', '0'] },
  'E5':     { frets: [0, 2, 2, -1, -1, -1], fingers: ['0', '1', '2', 'x', 'x', 'x'] },
  'Em9':    { frets: [0, 2, 0, 0, 0, 2], fingers: ['0', '1', '0', '0', '0', '2'] },
  'E/G#':   { frets: [4, 2, 2, 1, 0, 0], fingers: ['4', '2', '3', '1', '0', '0'] },

  // F
  'F':      { frets: [1, 3, 3, 2, 1, 1], barres: [1], fingers: ['1', '3', '4', '2', '1', '1'] },
  'Fm':     { frets: [1, 3, 3, 1, 1, 1], barres: [1], fingers: ['1', '3', '4', '1', '1', '1'] },
  'F7':     { frets: [1, 3, 1, 2, 1, 1], barres: [1], fingers: ['1', '3', '1', '2', '1', '1'] },
  'Fm7':    { frets: [1, 3, 1, 1, 1, 1], barres: [1], fingers: ['1', '3', '1', '1', '1', '1'] },
  'Fmaj7':  { frets: [-1, -1, 3, 2, 1, 0], fingers: ['x', 'x', '3', '2', '1', '0'] },
  'Fsus2':  { frets: [-1, -1, 3, 0, 1, 1], fingers: ['x', 'x', '3', '0', '1', '1'] },
  'F/E':    { frets: [0, -1, 3, 2, 1, 1], fingers: ['0', 'x', '3', '2', '1', '1'] },

  // G
  'G':      { frets: [3, 2, 0, 0, 0, 3], fingers: ['2', '1', '0', '0', '0', '3'] },
  'Gm':     { frets: [3, 5, 5, 3, 3, 3], barres: [3], fingers: ['1', '3', '4', '1', '1', '1'] },
  'G7':     { frets: [3, 2, 0, 0, 0, 1], fingers: ['3', '2', '0', '0', '0', '1'] },
  'Gm7':    { frets: [3, 5, 3, 3, 3, 3], barres: [3], fingers: ['1', '3', '1', '1', '1', '1'] },
  'Gmaj7':  { frets: [3, 2, 0, 0, 0, 2], fingers: ['2', '1', '0', '0', '0', '3'] },
  'Gsus4':  { frets: [3, 3, 0, 0, 1, 3], fingers: ['2', '3', '0', '0', '1', '4'] },
  'Gadd9':  { frets: [3, 0, 0, 2, 0, 3], fingers: ['2', '0', '0', '1', '0', '3'] },
  'G5':     { frets: [3, 5, 5, -1, -1, -1], fingers: ['1', '3', '4', 'x', 'x', 'x'] },
  'G/B':    { frets: [-1, 2, 0, 0, 3, 3], fingers: ['x', '1', '0', '0', '3', '4'] },
  'G/F#':   { frets: [2, 2, 0, 0, 0, 3], fingers: ['1', '2', '0', '0', '0', '3'] },
};

// Movable E-shape (root on 6th string, E=0) and A-shape (root on 5th string, A=0) templates
const E_SHAPES = {
  '':     { rel: [0, 2, 2, 1, 0, 0], barre: true, fingers: ['1', '3', '4', '2', '1', '1'] },
  'm':    { rel: [0, 2, 2, 0, 0, 0], barre: true, fingers: ['1', '3', '4', '1', '1', '1'] },
  '7':    { rel: [0, 2, 0, 1, 0, 0], barre: true, fingers: ['1', '3', '1', '2', '1', '1'] },
  'm7':   { rel: [0, 2, 0, 0, 0, 0], barre: true, fingers: ['1', '3', '1', '1', '1', '1'] },
  'maj7': { rel: [0, -1, 1, 1, 0, -1], barre: false, fingers: ['1', 'x', '3', '4', '2', 'x'] },
  'sus4': { rel: [0, 2, 2, 2, 0, 0], barre: true, fingers: ['1', '2', '3', '4', '1', '1'] },
  '5':    { rel: [0, 2, 2, -1, -1, -1], barre: false, fingers: ['1', '3', '4', 'x', 'x', 'x'] },
  'dim':  { rel: [0, 1, 2, 0, -1, -1], barre: false, fingers: ['1', '2', '4', '1', 'x', 'x'] },
  'aug':  { rel: [0, 3, 2, 1, 1, 0], barre: false, fingers: ['1', '4', '3', '2', '2', '1'] },
  '6':    { rel: [0, 2, 2, 1, 2, 0], barre: true, fingers: ['1', '2', '3', '1', '4', '1'] }
};

const A_SHAPES = {
  '':      { rel: [-1, 0, 2, 2, 2, 0], barre: true, fingers: ['x', '1', '2', '3', '4', '1'] },
  'm':     { rel: [-1, 0, 2, 2, 1, 0], barre: true, fingers: ['x', '1', '3', '4', '2', '1'] },
  '7':     { rel: [-1, 0, 2, 0, 2, 0], barre: true, fingers: ['x', '1', '3', '1', '4', '1'] },
  'm7':    { rel: [-1, 0, 2, 0, 1, 0], barre: true, fingers: ['x', '1', '3', '1', '2', '1'] },
  'maj7':  { rel: [-1, 0, 2, 1, 2, 0], barre: true, fingers: ['x', '1', '3', '2', '4', '1'] },
  'sus2':  { rel: [-1, 0, 2, 2, 0, 0], barre: true, fingers: ['x', '1', '3', '4', '1', '1'] },
  'sus4':  { rel: [-1, 0, 2, 2, 3, 0], barre: true, fingers: ['x', '1', '2', '3', '4', '1'] },
  'add9':  { rel: [-1, 0, 2, 4, 2, 0], barre: true, fingers: ['x', '1', '2', '4', '1', '1'] },
  '9':     { rel: [-1, 0, -1, 0, 0, 0], barre: false, fingers: ['x', '2', 'x', '3', '3', '3'] },
  '5':     { rel: [-1, 0, 2, 2, -1, -1], barre: false, fingers: ['x', '1', '3', '4', 'x', 'x'] },
  'dim':   { rel: [-1, 0, 1, 2, 1, -1], barre: false, fingers: ['x', '1', '2', '4', '3', 'x'] },
  'dim7':  { rel: [-1, 0, 1, -1, 1, -1], barre: false, fingers: ['x', '1', '2', 'x', '3', 'x'] }
};

function noteToSemitone(note) {
  let idx = NOTES_SHARP.indexOf(note);
  if (idx === -1) idx = NOTES_FLAT.indexOf(note);
  return idx;
}

/**
 * Look up or dynamically compute an accurate guitar voicing for ANY chord name.
 */
function getChordData(chordName) {
  if (!chordName) return null;
  const clean = chordName.trim();

  // 1. Exact curated match
  if (GUITAR_CHORDS[clean]) return GUITAR_CHORDS[clean];

  // 2. Strip slash bass if exact slash chord isn't in dictionary
  const baseChord = clean.includes('/') ? clean.split('/')[0] : clean;
  if (GUITAR_CHORDS[baseChord]) return GUITAR_CHORDS[baseChord];

  // 3. Parse root + quality
  const match = baseChord.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return null;

  const root = match[1];
  let quality = match[2] || '';
  const semi = noteToSemitone(root);
  if (semi === -1) return null;

  // Normalize aliases (M7 -> maj7, min -> m, etc.)
  quality = quality
    .replace(/^min/, 'm')
    .replace(/^M7$/, 'maj7')
    .replace(/^M$/, '')
    .replace(/^maj$/, '');

  // Check enharmonic equivalent in curated dictionary (e.g. Gb -> F#, Db -> C#)
  const sharpAlias = NOTES_SHARP[semi] + quality;
  const flatAlias = NOTES_FLAT[semi] + quality;
  if (GUITAR_CHORDS[sharpAlias]) return GUITAR_CHORDS[sharpAlias];
  if (GUITAR_CHORDS[flatAlias]) return GUITAR_CHORDS[flatAlias];

  // 4. Compute movable barre voicing (pick lower fret between E-shape and A-shape)
  const eFret = (semi - 4 + 12) % 12; // E = 4
  const aFret = (semi - 9 + 12) % 12; // A = 9

  const qKey = E_SHAPES[quality] || A_SHAPES[quality]
    ? quality
    : (quality.startsWith('m') && !quality.startsWith('maj') ? 'm' : '');

  const useAShape = A_SHAPES[qKey] && (!E_SHAPES[qKey] || (aFret > 0 && aFret < eFret));
  const shape = useAShape ? A_SHAPES[qKey] : (E_SHAPES[qKey] || A_SHAPES['']);
  const rootFret = useAShape ? (aFret === 0 ? 12 : aFret) : (eFret === 0 ? 12 : eFret);

  const frets = shape.rel.map((r) => (r < 0 ? -1 : r + rootFret));
  return {
    frets,
    barres: shape.barre && rootFret > 0 ? [rootFret] : [],
    fingers: shape.fingers
  };
}

/**
 * Transpose a chord string by semitones (+/-)
 */
function transposeChord(chord, semitones) {
  if (semitones === 0 || !chord) return chord;

  if (chord.includes('/')) {
    const parts = chord.split('/');
    return `${transposeChord(parts[0], semitones)}/${transposeChord(parts[1], semitones)}`;
  }

  const match = chord.match(/^([A-G][#b]?)(.*)$/);
  if (!match) return chord;

  const root = match[1];
  const quality = match[2];

  let noteIndex = NOTES_SHARP.indexOf(root);
  let useFlat = false;
  if (noteIndex === -1) {
    noteIndex = NOTES_FLAT.indexOf(root);
    useFlat = true;
  }
  if (noteIndex === -1) return chord;

  let newIndex = (noteIndex + semitones) % 12;
  if (newIndex < 0) newIndex += 12;

  const newRoot = useFlat ? NOTES_FLAT[newIndex] : NOTES_SHARP[newIndex];
  return newRoot + quality;
}

/**
 * Generate crisp SVG Fretboard Chord Diagram with automatic fret windowing
 */
function renderChordSVG(chordName, options = {}) {
  const data = getChordData(chordName);
  const compact = Boolean(options.compact);

  const width = compact ? 116 : 168;
  const height = compact ? 132 : 186;
  const numStrings = 6;
  const numFrets = 4;
  const startX = compact ? 24 : 34;
  const startY = compact ? 26 : 36;
  const stringSpacing = compact ? 14 : 21;
  const fretSpacing = compact ? 20 : 28;
  const dotR = compact ? 4.8 : 6.8;

  if (!data) {
    return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <text x="${width / 2}" y="${height / 2}" fill="#94a3b8" font-size="11" font-family="sans-serif" text-anchor="middle">No diagram</text>
    </svg>`;
  }

  // Automatic fret windowing so high-fret chords (e.g. C#m at 4fr, G#m at 4fr) always fit inside the 4-fret grid!
  const pressedFrets = data.frets.filter((f) => f > 0);
  const maxFret = pressedFrets.length ? Math.max(...pressedFrets) : 1;
  const minFret = pressedFrets.length ? Math.min(...pressedFrets) : 1;
  const baseFret = maxFret > numFrets ? minFret : 1;

  let svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">`;

  // Top nut (gold & thick) vs regular fret line
  const isNut = baseFret === 1;
  svg += `<line x1="${startX}" y1="${startY}" x2="${startX + stringSpacing * 5}" y2="${startY}" stroke="${isNut ? '#fbbf24' : '#64748b'}" stroke-width="${isNut ? (compact ? '3' : '4') : '1.5'}"/>`;

  // Fret lines
  for (let i = 1; i <= numFrets; i++) {
    const y = startY + i * fretSpacing;
    svg += `<line x1="${startX}" y1="${y}" x2="${startX + stringSpacing * 5}" y2="${y}" stroke="#475569" stroke-width="1.2"/>`;
  }

  // String lines (thicker on bass E, thinner on high e)
  for (let s = 0; s < numStrings; s++) {
    const x = startX + s * stringSpacing;
    svg += `<line x1="${x}" y1="${startY}" x2="${x}" y2="${startY + numFrets * fretSpacing}" stroke="#94a3b8" stroke-width="${(compact ? 0.8 : 1) + (numStrings - 1 - s) * 0.25}"/>`;
  }

  // Barres (spanning only strings that are actually barred at that fret)
  if (data.barres && data.barres.length > 0) {
    data.barres.forEach((absBarreFret) => {
      const relFret = absBarreFret - baseFret + 1;
      if (relFret >= 1 && relFret <= numFrets) {
        let firstS = -1;
        let lastS = -1;
        data.frets.forEach((f, idx) => {
          if (f === absBarreFret) {
            if (firstS === -1) firstS = idx;
            lastS = idx;
          }
        });
        if (firstS !== -1 && lastS > firstS) {
          const bx = startX + firstS * stringSpacing - dotR;
          const bw = (lastS - firstS) * stringSpacing + dotR * 2;
          const by = startY + (relFret - 0.5) * fretSpacing;
          svg += `<rect x="${bx}" y="${by - (compact ? 4.5 : 6)}" width="${bw}" height="${compact ? 9 : 12}" rx="${compact ? 4.5 : 6}" fill="#818cf8" opacity="0.88"/>`;
        }
      }
    });
  }

  // Finger markers, open 'o', muted '×'
  data.frets.forEach((fret, sIdx) => {
    const x = startX + sIdx * stringSpacing;
    if (fret === -1) {
      svg += `<text x="${x}" y="${startY - (compact ? 7 : 10)}" fill="#ef4444" font-size="${compact ? 10 : 12}" font-family="monospace" text-anchor="middle" font-weight="bold">×</text>`;
    } else if (fret === 0) {
      svg += `<circle cx="${x}" cy="${startY - (compact ? 10 : 13)}" r="${compact ? 3 : 4}" fill="none" stroke="#22c55e" stroke-width="1.5"/>`;
    } else if (fret > 0) {
      const relFret = fret - baseFret + 1;
      if (relFret >= 1 && relFret <= numFrets) {
        const y = startY + (relFret - 0.5) * fretSpacing;
        svg += `<circle cx="${x}" cy="${y}" r="${dotR}" fill="#6366f1" stroke="#ffffff" stroke-width="${compact ? 1 : 1.5}"/>`;
        if (!compact && data.fingers && data.fingers[sIdx] && data.fingers[sIdx] !== '0' && data.fingers[sIdx] !== 'x') {
          svg += `<text x="${x}" y="${y + 3.2}" fill="#ffffff" font-size="9" font-family="sans-serif" text-anchor="middle" font-weight="bold">${data.fingers[sIdx]}</text>`;
        }
      }
    }
  });

  // Base Fret indicator (e.g. "4fr")
  if (baseFret > 1) {
    svg += `<text x="${startX - (compact ? 5 : 7)}" y="${startY + fretSpacing * 0.65}" fill="#fbbf24" font-size="${compact ? 9 : 11}" font-weight="bold" font-family="sans-serif" text-anchor="end">${baseFret}fr</text>`;
  }

  // String names along bottom
  if (!compact) {
    const names = ['E', 'A', 'D', 'G', 'B', 'e'];
    names.forEach((n, idx) => {
      const x = startX + idx * stringSpacing;
      svg += `<text x="${x}" y="${startY + numFrets * fretSpacing + 16}" fill="#64748b" font-size="9" font-family="monospace" text-anchor="middle">${n}</text>`;
    });
  }

  svg += `</svg>`;
  return svg;
}

window.AuraChords = {
  transposeChord,
  renderChordSVG,
  getChordData,
  GUITAR_CHORDS
};
