const fs = require('fs');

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

    if (/^[-=_~*]{5,}$/.test(t) || /^VIDEO TUTORIAL\s*-/i.test(t)) continue;
    if (/^(tabbed by|transcribed by|email:\s*\S+@\S+)/i.test(t)) continue;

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
  const chordsSet = new Set();
  for (const l of compactLines) {
    const t = l.trim();
    if (!t || (t.startsWith('[') && t.endsWith(']'))) continue;
    if (isChordLine(l)) {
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
    verified: chordLineCount >= 2 && chordsSet.size >= 2
  };
}

async function fetchUG(url) {
  const resp = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    },
    signal: AbortSignal.timeout(12000)
  });
  if (!resp.ok) return null;
  const html = await resp.text();
  const m = html.match(/class="js-store"[^>]*data-content="([^"]+)"/);
  if (!m) return null;
  const data = JSON.parse(decodeHtmlEntities(m[1]));
  const pageData = data?.store?.page?.data || {};
  const tab = pageData.tab || {};
  const tabView = pageData.tab_view || {};
  const rawContent = tabView?.wiki_tab?.content || tab?.content || '';
  if (!rawContent) return null;

  return {
    title: String(tab.song_name || '').replace(/\s*\(ver\s*\d+\)/i, '').trim(),
    artist: String(tab.artist_name || '').trim(),
    key: String(tab.tonality_name || ''),
    capo: tabView?.meta?.capo ? `${tabView.meta.capo} fret` : '',
    rawContent
  };
}

async function findYouTube(artist, title) {
  try {
    const q = `${artist} ${title} official audio`;
    const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) return '';
    const html = await r.text();
    const m = html.match(/"videoId":"([\w-]{11})"/);
    return m ? `https://www.youtube.com/watch?v=${m[1]}` : '';
  } catch {
    return '';
  }
}

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

(async () => {
  const existing = JSON.parse(fs.readFileSync('c:/AI/TAB/ug_my_tabs.json', 'utf8'));
  const incoming = JSON.parse(fs.readFileSync('c:/AI/TAB/ug_rz666_tabs.json', 'utf8'));

  const seenKeys = new Set(existing.map((s) => norm(s.title) + '|' + norm(s.artist)));
  const toFetch = [];
  for (const item of incoming) {
    const k = norm(item.title) + '|' + norm(item.artist);
    if (seenKeys.has(k)) continue;
    // Skip Guitar Pro / Official / Pro paid-only binary URLs
    if (/-(guitar-pro|official|pro|power|drum)-\d+/i.test(item.url || '')) continue;
    seenKeys.add(k);
    toFetch.push(item);
  }

  console.log(`Existing: ${existing.length}, Incoming: ${incoming.length}, New chord/tab URLs to fetch: ${toFetch.length}`);

  const merged = [...existing];
  let done = 0;
  let imported = 0;
  let skipped = 0;
  let ytFound = 0;

  const CONCURRENCY = 2;
  let cursor = 0;

  async function worker() {
    while (cursor < toFetch.length) {
      const idx = cursor++;
      const item = toFetch[idx];
      try {
        const fetched = await fetchUG(item.url);
        if (!fetched || !fetched.rawContent) {
          skipped++;
        } else {
          const title = fetched.title || item.title;
          const artist = fetched.artist || item.artist;
          const res = cleanAndVerify(fetched.rawContent, title, artist);
          if (res.content.length < 40) {
            skipped++;
          } else {
            const ytInTab = fetched.rawContent.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
            const youtube = ytInTab
              ? `https://www.youtube.com/watch?v=${ytInTab[1]}`
              : await findYouTube(artist, title);
            if (youtube) ytFound++;

            const tags = ['Ultimate Guitar', 'Favorites'];
            if (res.verified) tags.push('Verified');

            merged.push({
              id: 'ug_rz_' + (idx + 1) + '_' + Math.random().toString(36).slice(2, 6),
              title,
              artist,
              key: fetched.key || '',
              capo: fetched.capo || '',
              speed: 3,
              youtube,
              favorite: true,
              tags,
              url: item.url,
              content: res.content,
              updatedAt: Date.now()
            });
            imported++;
          }
        }
      } catch (e) {
        skipped++;
      }

      done++;
      await new Promise((r) => setTimeout(r, 350));
      if (done % 25 === 0 || done === toFetch.length) {
        console.log(`Progress: ${done}/${toFetch.length} (imported: ${imported}, yt: ${ytFound}, skipped: ${skipped})`);
        fs.writeFileSync('c:/AI/TAB/ug_my_tabs.json', JSON.stringify(merged, null, 2), 'utf8');
        fs.writeFileSync('c:/AI/TAB/songs-data.js', 'window.UG_DEFAULT_SONGS = ' + JSON.stringify(merged, null, 2) + ';\n', 'utf8');
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  fs.writeFileSync('c:/AI/TAB/ug_my_tabs.json', JSON.stringify(merged, null, 2), 'utf8');
  fs.writeFileSync('c:/AI/TAB/songs-data.js', 'window.UG_DEFAULT_SONGS = ' + JSON.stringify(merged, null, 2) + ';\n', 'utf8');
  console.log(`COMPLETE! Total library size: ${merged.length} songs (newly imported: ${imported}, YouTube matched: ${ytFound}, skipped: ${skipped})`);
})();
