const fs = require('fs');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const CHORD_TOKEN_RE = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M)?[0-9]?(?:(?:sus|add|maj|min|dim|aug)[0-9]?)?(?:\/[A-G][#b]?)?$/;
const CHORD_EXTRACT_RE = /\b([A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M)?[0-9]?(?:(?:sus|add|maj|min|dim|aug)[0-9]?)?(?:\/[A-G][#b]?)?)(?!\w|[#b])/g;

function isChordLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^[eBGDAE]\|[-0-9hHpPbBrRsS\/\\~x|()\s]+$/.test(trimmed)) return false;
  const cleaned = trimmed.replace(/[|()[\].,*]/g, ' ');
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  let chordCount = 0;
  for (const tok of tokens) {
    if (CHORD_TOKEN_RE.test(tok) || tok === 'N.C.' || tok === 'NC' || /^x\d+$/i.test(tok)) {
      chordCount++;
    }
  }
  return (chordCount >= 1 && chordCount / tokens.length >= 0.5) || chordCount >= 2;
}

function cleanAndVerify(rawContent, title, artist) {
  let text = String(rawContent || '')
    .replace(/\r\n/g, '\n')
    .replace(/\[ch\]/gi, '')
    .replace(/\[\/ch\]/gi, '')
    .replace(/\[tab\]/gi, '')
    .replace(/\[\/tab\]/gi, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&');

  const rawLines = text.split('\n');
  const cleanedLines = [];
  let started = false;

  const escTitle = title ? title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  const escArtist = artist ? artist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';

  for (let i = 0; i < rawLines.length; i++) {
    let line = rawLines[i].replace(/\s+$/, '');
    const t = line.trim();

    if (!started) {
      if (!t) continue;
      if (/^[.\-_=~*#\s|]{2,}$/.test(t)) continue;
      if (/^(standard tuning|tuning|capo|drop|half step|video tutorial|https?:\/\/|tabbed|transcribed|submitted|author|composer|chord chart|chords used|from the album|tracks?:|email:|strumming)/i.test(t)) continue;
      if (escTitle && new RegExp(`^${escTitle}(\\s*[-–(].*)?$`, 'i').test(t)) continue;
      if (escArtist && new RegExp(`^${escArtist}(\\s*[-–(].*)?$`, 'i').test(t)) continue;
      if (t.length > 40 && /\b(acoustic|guitar|version|album|tune|play along|tabbed|rate|enjoy|submitted|chords?)\b/i.test(t) && !isChordLine(line)) {
        continue;
      }
      started = true;
    }

    // Remove stray contributor emails/credits or separator bars anywhere
    if (/^[-=_~*]{5,}$/.test(t) || /^VIDEO TUTORIAL\s*-/i.test(t)) continue;
    if (/^(tabbed by|transcribed by|email:\s*\S+@\S+)/i.test(t)) continue;

    // Normalize section headers
    const secMatch = t.match(/^(Intro|Verse\s*\d*|Pre-?Chorus|Chorus|Bridge|Solo|Interlude|Instrumental|Outro|Refrain|Hook|Coda)\s*:?$/i);
    if (secMatch) {
      line = `[${secMatch[1].trim()}]`;
    }

    cleanedLines.push(line);
  }

  const compactLines = [];
  let blankRun = 0;
  for (const l of cleanedLines) {
    if (!l.trim()) {
      blankRun++;
      if (blankRun <= 1) compactLines.push('');
    } else {
      blankRun = 0;
      compactLines.push(l);
    }
  }

  const content = compactLines.join('\n').trim();
  let chordLineCount = 0;
  let sectionCount = 0;
  const chordsSet = new Set();

  for (const l of compactLines) {
    const t = l.trim();
    if (!t) continue;
    if (t.startsWith('[') && t.endsWith(']')) sectionCount++;
    else if (isChordLine(l)) {
      chordLineCount++;
      let m;
      CHORD_EXTRACT_RE.lastIndex = 0;
      while ((m = CHORD_EXTRACT_RE.exec(l)) !== null) {
        if (CHORD_TOKEN_RE.test(m[1])) chordsSet.add(m[1]);
      }
    }
  }

  return {
    content,
    verified: chordLineCount >= 2 && chordsSet.size >= 2,
    chordLineCount,
    sectionCount,
    chordsCount: chordsSet.size
  };
}

async function findYouTube(artist, title) {
  try {
    const q = `${artist} ${title} song`;
    const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': USER_AGENT }
    });
    const html = await r.text();
    const m = html.match(/"videoId":"([\w-]{11})"/);
    return m ? `https://www.youtube.com/watch?v=${m[1]}` : '';
  } catch {
    return '';
  }
}

(async () => {
  const songs = JSON.parse(fs.readFileSync('c:/AI/TAB/ug_my_tabs.json', 'utf8'));
  let verifiedCount = 0;
  let ytFixed = 0;
  const unverified = [];

  for (const s of songs) {
    const res = cleanAndVerify(s.content, s.title, s.artist);
    s.content = res.content;
    s.key = s.key || '';
    s.capo = s.capo || '';
    s.speed = (typeof s.speed === 'number' && s.speed >= 0 && s.speed <= 10) ? s.speed : 3;

    if (!s.youtube) {
      const yt = await findYouTube(s.artist, s.title);
      if (yt) {
        s.youtube = yt;
        ytFixed++;
        console.log(`Fixed YouTube for ${s.title} (${s.artist}): ${yt}`);
      }
    }

    if (res.verified) {
      verifiedCount++;
      if (!Array.isArray(s.tags)) s.tags = [];
      if (!s.tags.includes('Verified')) s.tags.push('Verified');
    } else {
      unverified.push({ title: s.title, artist: s.artist, chordLines: res.chordLineCount, chords: res.chordsCount });
    }
  }

  fs.writeFileSync('c:/AI/TAB/ug_my_tabs.json', JSON.stringify(songs, null, 2), 'utf8');
  fs.writeFileSync('c:/AI/TAB/songs-data.js', 'window.UG_DEFAULT_SONGS = ' + JSON.stringify(songs, null, 2) + ';\n', 'utf8');

  console.log(`Done! Total: ${songs.length}, Verified chord sheets: ${verifiedCount}, YouTube fixed: ${ytFixed}`);
  console.log('Non-chord / Tab-only items:', unverified);
})();
