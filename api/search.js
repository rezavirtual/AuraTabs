/**
 * AuraTabs Serverless API - Live Internet Chord Search
 * Searches Ultimate Guitar (primary) and E-Chords (fallback) for guitar chords.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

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

async function searchUltimateGuitar(query) {
  const url = `https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(query)}`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9'
    }
  });
  if (!resp.ok) {
    throw new Error(`UG search HTTP ${resp.status}`);
  }
  const html = await resp.text();
  const match = html.match(/class="js-store"[^>]*data-content="([^"]+)"/);
  if (!match) return [];

  const data = JSON.parse(decodeHtmlEntities(match[1]));
  const rawResults = data?.store?.page?.data?.results || [];

  const qLower = query.toLowerCase().trim();

  return rawResults
    .filter((item) => {
      if (!item || !item.tab_url) return false;
      if (item.marketing_type) return false; // Exclude paid Pro/Official ads
      const type = String(item.type || '');
      return type === 'Chords' || type === 'Ukulele Chords';
    })
    .map((item, idx) => {
      const title = String(item.song_name || 'Unknown Song').trim();
      const artist = String(item.artist_name || 'Unknown Artist').trim();
      const aLower = artist.toLowerCase();
      const tLower = title.toLowerCase();

      // Prioritize exact artist/title matches while preserving UG's own relevance order
      let matchTier = 0;
      if (aLower === qLower || tLower === qLower) matchTier = 3;
      else if (aLower.startsWith(qLower) || tLower.startsWith(qLower)) matchTier = 2;
      else if (aLower.includes(qLower) || tLower.includes(qLower)) matchTier = 1;

      return {
        title,
        artist,
        rating: Number(item.rating || 0),
        votes: Number(item.votes || 0),
        version: Number(item.version || 1),
        type: String(item.type || 'Chords'),
        tonality: String(item.tonality_name || ''),
        source: 'Ultimate Guitar',
        url: String(item.tab_url),
        _tier: matchTier,
        _idx: idx
      };
    })
    .sort((a, b) => {
      if (b._tier !== a._tier) return b._tier - a._tier;
      return a._idx - b._idx;
    })
    .slice(0, 25)
    .map(({ _tier, _idx, ...rest }) => rest);
}

async function searchEChords(query) {
  const url = `https://www.e-chords.com/search-all/${encodeURIComponent(query)}`;
  const resp = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept': 'text/html' }
  });
  if (!resp.ok) return [];
  const html = await resp.text();
  const results = [];
  const linkRe = /<a[^>]+href="(https:\/\/www\.e-chords\.com\/chords\/[^"]+)"[^>]*>([^<]+)<\/a>/gi;
  let m;
  const seen = new Set();
  while ((m = linkRe.exec(html)) !== null && results.length < 10) {
    const tabUrl = m[1];
    if (seen.has(tabUrl)) continue;
    seen.add(tabUrl);
    const slugParts = tabUrl.replace('https://www.e-chords.com/chords/', '').split('/');
    const artist = (slugParts[0] || 'Unknown').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const title = decodeHtmlEntities(m[2]).trim() || (slugParts[1] || 'Song').replace(/-/g, ' ');
    results.push({
      title,
      artist,
      rating: 4.0,
      votes: 0,
      version: 1,
      type: 'Chords',
      tonality: '',
      source: 'E-Chords',
      url: tabUrl
    });
  }
  return results;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const query = String(req.query?.q || '').trim();
  if (!query || query.length < 2) {
    return res.status(400).json({ error: 'Please provide a search query (?q=...)' });
  }

  try {
    let results = [];
    let sourcesUsed = [];

    try {
      const ug = await searchUltimateGuitar(query);
      if (ug.length > 0) {
        results = results.concat(ug);
        sourcesUsed.push('Ultimate Guitar');
      }
    } catch (e) {
      console.warn('UG search failed:', e.message);
    }

    if (results.length < 5) {
      try {
        const ec = await searchEChords(query);
        if (ec.length > 0) {
          results = results.concat(ec);
          sourcesUsed.push('E-Chords');
        }
      } catch (e) {
        console.warn('E-Chords search failed:', e.message);
      }
    }

    return res.status(200).json({
      query,
      count: results.length,
      sources: sourcesUsed,
      results
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Search failed' });
  }
};
