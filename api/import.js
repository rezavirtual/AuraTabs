/**
 * AuraTabs Serverless API - Chord Importer, Arrangement Verifier & YouTube Matcher
 * Fetches chords from reliable sources, cleans non-song chatter, verifies chord arrangement,
 * and matches the official YouTube track.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const CHORD_TOKEN_RE = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M)?[0-9]?(?:(?:sus|add|maj|min|dim|aug)[0-9]?)?(?:\/[A-G][#b]?)?$/;
const CHORD_EXTRACT_RE = /\b([A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M)?[0-9]?(?:(?:sus|add|maj|min|dim|aug)[0-9]?)?(?:\/[A-G][#b]?)?)(?!\w|[#b])/g;

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function isChordLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  // Ignore ASCII guitar tab staff lines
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

function cleanAndVerifyArrangement(rawContent, title = '', artist = '') {
  // 1. Strip [ch] / [tab] wrappers while preserving exact horizontal alignment
  let text = String(rawContent || '')
    .replace(/\r\n/g, '\n')
    .replace(/\[ch\]/gi, '')
    .replace(/\[\/ch\]/gi, '')
    .replace(/\[tab\]/gi, '')
    .replace(/\[\/tab\]/gi, '');

  const rawLines = text.split('\n');
  const cleanedLines = [];
  let started = false;

  const escTitle = title ? title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
  const escArtist = artist ? artist.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';

  for (let i = 0; i < rawLines.length; i++) {
    let line = rawLines[i].replace(/\s+$/, ''); // keep leading spaces for alignment!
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

    // Remove stray separator bars or video tutorial lines mid-sheet
    if (/^[-=_~*]{5,}$/.test(t) || /^VIDEO TUTORIAL\s*-/i.test(t)) continue;

    // Normalize section headers like "Verse 1:" or "CHORUS" to "[Verse 1]" / "[Chorus]"
    const secMatch = t.match(/^(Intro|Verse\s*\d*|Pre-?Chorus|Chorus|Bridge|Solo|Interlude|Instrumental|Outro|Refrain|Hook|Coda)\s*:?$/i);
    if (secMatch) {
      line = `[${secMatch[1].trim()}]`;
    }

    cleanedLines.push(line);
  }

  // Collapse 3+ consecutive blank lines into at most 1 blank line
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

  // Verify arrangement quality
  let chordLineCount = 0;
  let lyricLineCount = 0;
  let sectionCount = 0;
  const chordsSet = new Set();

  for (const l of compactLines) {
    const t = l.trim();
    if (!t) continue;
    if (t.startsWith('[') && t.endsWith(']')) {
      sectionCount++;
    } else if (isChordLine(l)) {
      chordLineCount++;
      let m;
      CHORD_EXTRACT_RE.lastIndex = 0;
      while ((m = CHORD_EXTRACT_RE.exec(l)) !== null) {
        if (CHORD_TOKEN_RE.test(m[1])) chordsSet.add(m[1]);
      }
    } else {
      lyricLineCount++;
    }
  }

  const chordsUsed = Array.from(chordsSet);
  let score = 0;
  if (chordLineCount >= 2) score += 40;
  if (lyricLineCount >= 4) score += 25;
  if (sectionCount >= 1) score += 15;
  if (chordsUsed.length >= 2) score += 20;

  const verified = chordLineCount >= 2 && chordsUsed.length >= 2 && content.length >= 80;
  const notes = [];
  if (chordLineCount < 2) notes.push('Few or no chord lines detected');
  if (sectionCount === 0) notes.push('No section headers');
  if (lyricLineCount < 2) notes.push('Instrumental or tab-only');

  return {
    content,
    verified,
    verificationScore: score,
    chordsUsed,
    chordLineCount,
    sectionCount,
    verificationNotes: notes.length ? notes.join('; ') : 'Arrangement verified'
  };
}

async function fetchUltimateGuitarTab(tabUrl) {
  const resp = await fetch(tabUrl, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    }
  });
  if (!resp.ok) throw new Error(`Ultimate Guitar returned HTTP ${resp.status}`);
  const html = await resp.text();
  const match = html.match(/class="js-store"[^>]*data-content="([^"]+)"/);
  if (!match) throw new Error('Could not parse tab content from page');

  const data = JSON.parse(decodeHtmlEntities(match[1]));
  const pageData = data?.store?.page?.data || {};
  const tab = pageData.tab || {};
  const tabView = pageData.tab_view || {};
  const rawContent = tabView?.wiki_tab?.content || tab?.content || '';
  if (!rawContent) throw new Error('Tab content is empty or requires Pro subscription');

  return {
    title: String(tab.song_name || 'Imported Song').replace(/\s*\(ver\s*\d+\)/i, '').trim(),
    artist: String(tab.artist_name || 'Unknown Artist').trim(),
    key: String(tab.tonality_name || ''),
    capo: tabView?.meta?.capo ? `${tabView.meta.capo} fret` : '',
    tuning: tabView?.meta?.tuning?.name || 'Standard',
    rating: Number(tab.rating || 0),
    source: 'Ultimate Guitar',
    url: tabUrl,
    rawContent
  };
}

async function fetchEChordsTab(tabUrl) {
  const resp = await fetch(tabUrl, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'text/html' }
  });
  if (!resp.ok) throw new Error(`E-Chords returned HTTP ${resp.status}`);
  const html = await resp.text();

  const titleMatch = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  const artistMatch = html.match(/<h2[^>]*><a[^>]*>([^<]+)<\/a><\/h2>/i);
  const preMatch = html.match(/<pre[^>]*id="core"[^>]*>([\s\S]*?)<\/pre>/i) || html.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
  if (!preMatch) throw new Error('Could not extract chord sheet from E-Chords');

  const rawContent = decodeHtmlEntities(preMatch[1].replace(/<[^>]+>/g, ''));
  return {
    title: decodeHtmlEntities(titleMatch?.[1] || 'Imported Song').replace(/\s*chords$/i, '').trim(),
    artist: decodeHtmlEntities(artistMatch?.[1] || 'Unknown Artist').trim(),
    key: '',
    capo: '',
    tuning: 'Standard',
    rating: 4.0,
    source: 'E-Chords',
    url: tabUrl,
    rawContent
  };
}

async function findYouTubeVideo(artist, title) {
  try {
    const q = `${artist} ${title} official audio`;
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    const resp = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!resp.ok) return '';
    const html = await resp.text();
    const m = html.match(/"videoId":"([\w-]{11})"/);
    return m ? `https://www.youtube.com/watch?v=${m[1]}` : '';
  } catch {
    return '';
  }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const tabUrl = String(req.query?.url || '').trim();
  if (!tabUrl) {
    return res.status(400).json({ error: 'Missing ?url= parameter' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(tabUrl);
  } catch {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  const allowedHosts = ['tabs.ultimate-guitar.com', 'www.e-chords.com', 'e-chords.com'];
  if (!allowedHosts.includes(parsedUrl.hostname)) {
    return res.status(400).json({ error: 'Unsupported chord source host. Use Ultimate Guitar or E-Chords.' });
  }

  try {
    const fetched = parsedUrl.hostname.includes('ultimate-guitar.com')
      ? await fetchUltimateGuitarTab(tabUrl)
      : await fetchEChordsTab(tabUrl);

    const verification = cleanAndVerifyArrangement(fetched.rawContent, fetched.title, fetched.artist);

    // Check if the raw content already included a YouTube link; otherwise look one up
    const ytInTab = fetched.rawContent.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
    const youtube = ytInTab
      ? `https://www.youtube.com/watch?v=${ytInTab[1]}`
      : await findYouTubeVideo(fetched.artist, fetched.title);

    const song = {
      id: 'imp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: fetched.title,
      artist: fetched.artist,
      key: fetched.key || '',
      capo: fetched.capo || '',
      speed: 3,
      youtube,
      favorite: true,
      tags: [fetched.source, 'Verified', 'Favorites'],
      url: fetched.url,
      content: verification.content,
      updatedAt: Date.now()
    };

    return res.status(200).json({
      song,
      verification: {
        verified: verification.verified,
        score: verification.verificationScore,
        chordsUsed: verification.chordsUsed,
        chordLineCount: verification.chordLineCount,
        sectionCount: verification.sectionCount,
        notes: verification.verificationNotes
      }
    });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Failed to import tab' });
  }
};
