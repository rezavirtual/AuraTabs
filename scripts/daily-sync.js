/**
 * AuraTabs Daily PC Sync & Deduplication Engine
 * - Reads any ug_*.json exports in C:\AI\TAB\ and URLs in C:\AI\TAB\tab-urls.txt
 * - Fetches missing/new songs gently (rate-limit safe), cleans & verifies chords, matches YouTube
 * - Strictly deduplicates all songs (keeping the richest verified version with YouTube)
 * - Auto-commits and pushes to GitHub (triggering Vercel, GitHub Pages & Cloud Sync) when changed
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = 'c:/AI/TAB';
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

function normTitle(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\(ver\s*\d+\)/gi, '')
    .replace(/^mega\s*-\s*/i, '')
    .replace(/[^a-z0-9]/g, '');
}

function normArtist(s) {
  let a = String(s || '')
    .toLowerCase()
    .replace(/\(malaysia\)/gi, '')
    .replace(/\bthe\b/g, '')
    .replace(/[^a-z0-9]/g, '');
  // Normalize known spelling aliases
  if (a === 'exists') a = 'exist';
  if (a === 'achikspin') a = 'spin';
  if (a === 'miscunsignedbands') a = 'mega';
  return a;
}

function songKey(title, artist) {
  return `${normTitle(title)}|${normArtist(artist)}`;
}

function scoreSongQuality(s) {
  let score = 0;
  if (s.youtube) score += 50;
  if (s.key) score += 10;
  if (s.capo) score += 10;
  if (Array.isArray(s.tags) && s.tags.includes('Verified')) score += 30;
  score += Math.min(40, Math.floor((s.content || '').length / 100));
  if (/misc unsigned/i.test(s.artist || '')) score -= 40;
  return score;
}

function deduplicateSongs(songs) {
  const bestByKey = new Map();
  let removed = 0;
  for (const s of songs) {
    const k = songKey(s.title, s.artist);
    if (!bestByKey.has(k)) {
      bestByKey.set(k, s);
    } else {
      removed++;
      const cur = bestByKey.get(k);
      if (scoreSongQuality(s) > scoreSongQuality(cur)) {
        // Preserve YouTube link if old had it and new doesn't
        if (!s.youtube && cur.youtube) s.youtube = cur.youtube;
        bestByKey.set(k, s);
      } else if (!cur.youtube && s.youtube) {
        cur.youtube = s.youtube;
      }
    }
  }
  return { songs: Array.from(bestByKey.values()), removed };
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
    if (CHORD_TOKEN_RE.test(tok) || tok === 'N.C.' || tok === 'NC' || /^x\d+$/i.test(tok)) chordCount++;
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
      if (t.length > 40 && /\b(acoustic|guitar|version|album|tune|play along|tabbed|rate|enjoy|submitted|chords?)\b/i.test(t) && !isChordLine(line)) continue;
      started = true;
    }
    if (/^[-=_~*]{5,}$/.test(t) || /^VIDEO TUTORIAL\s*-/i.test(t)) continue;
    if (/^(tabbed by|transcribed by|email:\s*\S+@\S+)/i.test(t)) continue;
    const secMatch = t.match(/^(Intro|Verse\s*\d*|Pre-?Chorus|Chorus|Bridge|Solo|Interlude|Instrumental|Outro|Refrain|Hook|Coda)\s*:?$/i);
    if (secMatch) line = `[${secMatch[1].trim()}]`;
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
  return { content, verified: chordLineCount >= 2 && chordsSet.size >= 2 };
}

async function fetchUG(url) {
  const resp = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'text/html,application/xhtml+xml' },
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
    const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title} official audio`)}`, {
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

function bumpSyncVersion(tag) {
  const cloudPath = path.join(ROOT, 'cloud-sync.js');
  const appPath = path.join(ROOT, 'app.js');
  const htmlPath = path.join(ROOT, 'index.html');
  const swPath = path.join(ROOT, 'sw.js');

  fs.writeFileSync(cloudPath, fs.readFileSync(cloudPath, 'utf8').replace(/const CLOUD_SEED_VERSION = '[^']+'/, `const CLOUD_SEED_VERSION = '${tag}'`), 'utf8');
  fs.writeFileSync(appPath, fs.readFileSync(appPath, 'utf8').replace(/const CURRENT_VERSION = '[^']+'/, `const CURRENT_VERSION = '${tag}'`), 'utf8');
  fs.writeFileSync(htmlPath, fs.readFileSync(htmlPath, 'utf8').replace(/\?v=[\w.-]+/g, `?v=${tag}`), 'utf8');
  fs.writeFileSync(swPath, fs.readFileSync(swPath, 'utf8').replace(/const CACHE_NAME = '[^']+'/, `const CACHE_NAME = 'auratabs-${tag}'`), 'utf8');
}

(async () => {
  const modeDedupeOnly = process.argv.includes('--dedupe-only');
  const skipPush = process.argv.includes('--no-push');

  const tabsPath = path.join(ROOT, 'ug_my_tabs.json');
  const songsJsPath = path.join(ROOT, 'songs-data.js');

  let existing = JSON.parse(fs.readFileSync(tabsPath, 'utf8'));
  const dedupe1 = deduplicateSongs(existing);
  existing = dedupe1.songs;
  let changed = dedupe1.removed > 0;
  console.log(`Initial dedupe: ${existing.length} unique songs (removed ${dedupe1.removed} duplicates)`);

  if (!modeDedupeOnly) {
    // Collect candidate URLs from all ug_*.json exports (except ug_my_tabs.json) and tab-urls.txt
    const candidates = [];
    for (const f of fs.readdirSync(ROOT)) {
      if (/^ug_.*\.json$/i.test(f) && f !== 'ug_my_tabs.json') {
        try {
          const arr = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
          if (Array.isArray(arr)) candidates.push(...arr);
        } catch {}
      }
    }

    const urlFile = path.join(ROOT, 'tab-urls.txt');
    if (fs.existsSync(urlFile)) {
      const lines = fs.readFileSync(urlFile, 'utf8').split(/\r?\n/);
      for (const l of lines) {
        const u = l.trim();
        if (u && !u.startsWith('#') && /^https?:\/\//i.test(u)) {
          candidates.push({ title: '', artist: '', url: u });
        }
      }
    }

    const existingKeys = new Set(existing.map((s) => songKey(s.title, s.artist)));
    const existingUrls = new Set(existing.map((s) => s.url).filter(Boolean));
    const toFetch = [];

    for (const c of candidates) {
      if (!c.url || existingUrls.has(c.url)) continue;
      if (/-(guitar-pro|official|pro|power|drum)-\d+/i.test(c.url)) continue;
      if (c.title && c.artist && existingKeys.has(songKey(c.title, c.artist))) continue;
      existingUrls.add(c.url);
      toFetch.push(c);
    }

    console.log(`New songs to fetch: ${toFetch.length}`);
    let imported = 0;
    for (let i = 0; i < toFetch.length; i++) {
      const item = toFetch[i];
      try {
        const fetched = await fetchUG(item.url);
        if (fetched && fetched.rawContent) {
          const title = fetched.title || item.title || 'Untitled';
          const artist = fetched.artist || item.artist || 'Unknown Artist';
          if (!existingKeys.has(songKey(title, artist))) {
            const res = cleanAndVerify(fetched.rawContent, title, artist);
            if (res.content.length >= 40) {
              const ytInTab = fetched.rawContent.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
              const youtube = ytInTab
                ? `https://www.youtube.com/watch?v=${ytInTab[1]}`
                : await findYouTube(artist, title);
              const tags = ['Ultimate Guitar', 'Favorites'];
              if (res.verified) tags.push('Verified');
              existing.push({
                id: 'ug_sync_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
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
              existingKeys.add(songKey(title, artist));
              imported++;
              changed = true;
            }
          }
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 450));
    }

    // Fill up to 40 missing YouTube links per run gently
    let ytFilled = 0;
    for (const s of existing) {
      if (ytFilled >= 40) break;
      if (!s.youtube) {
        const yt = await findYouTube(s.artist, s.title);
        if (yt) {
          s.youtube = yt;
          ytFilled++;
          changed = true;
        }
        await new Promise((r) => setTimeout(r, 300));
      }
    }

    console.log(`Fetched ${imported} new songs, filled ${ytFilled} YouTube links.`);
  }

  const finalDedupe = deduplicateSongs(existing);
  const finalSongs = finalDedupe.songs;
  if (finalDedupe.removed > 0) changed = true;

  if (changed) {
    fs.writeFileSync(tabsPath, JSON.stringify(finalSongs, null, 2), 'utf8');
    fs.writeFileSync(songsJsPath, 'window.UG_DEFAULT_SONGS = ' + JSON.stringify(finalSongs, null, 2) + ';\n', 'utf8');
    const tag = 'v_' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    bumpSyncVersion(tag);
    console.log(`Saved ${finalSongs.length} unique songs (version ${tag}).`);

    if (!skipPush) {
      try {
        execSync('git add ug_my_tabs.json songs-data.js cloud-sync.js app.js index.html sw.js tab-urls.txt scripts/daily-sync.js', { cwd: ROOT, stdio: 'inherit' });
        execSync(`git commit -m "chore(sync): daily PC sync (${finalSongs.length} unique verified songs)"`, { cwd: ROOT, stdio: 'inherit' });
        execSync('git push origin main', { cwd: ROOT, stdio: 'inherit' });
        console.log('Pushed to GitHub & Vercel!');
      } catch (e) {
        console.warn('Git push skipped/failed:', e.message);
      }
    }
  } else {
    console.log(`No changes needed (${finalSongs.length} unique songs already up to date).`);
  }
})();
