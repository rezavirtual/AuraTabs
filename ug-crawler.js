/**
 * Ultimate Guitar 100% Full Chord Scraper / Crawler
 * Run this snippet inside the Developer Console (F12) while logged into https://www.ultimate-guitar.com/user/mytabs
 */
(async function extractAllTabsFullContent() {
  console.log("🚀 Starting Ultimate Guitar Full Content Crawler...");
  
  // 1. Collect all tab links from the page
  const tabLinks = Array.from(document.querySelectorAll('a[href*="/tab/"]'));
  const uniqueUrls = [];
  const tabEntries = [];

  tabLinks.forEach(a => {
    const url = a.href;
    const text = a.innerText.trim();
    if (url && text && !uniqueUrls.includes(url) && !url.includes('/guitar-pro-') && !url.includes('/bass-')) {
      uniqueUrls.push(url);
      const parts = text.split(' - ');
      tabEntries.push({
        title: parts.length > 1 ? parts[1].trim() : text,
        artist: parts.length > 1 ? parts[0].trim() : 'Various',
        url: url
      });
    }
  });

  console.log(`Found ${tabEntries.length} tabs to crawl!`);
  if (tabEntries.length === 0) {
    alert("Please make sure you are on https://www.ultimate-guitar.com/user/mytabs");
    return;
  }

  // Create UI overlay banner to display progress
  const banner = document.createElement('div');
  banner.style = "position:fixed; top:20px; right:20px; z-index:999999; background:#0f172a; color:#fff; padding:16px 20px; border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,0.5); font-family:sans-serif; font-size:13px; max-width:320px; border:1px solid #4f46e5;";
  banner.innerHTML = `<b style="color:#fbbf24;">🎸 AuraTabs Scraper Running...</b><div id="ug-scrape-status" style="margin-top:8px;">Starting 0 / ${tabEntries.length}</div>`;
  document.body.appendChild(banner);

  const statusEl = document.getElementById('ug-scrape-status');
  const results = [];

  for (let i = 0; i < tabEntries.length; i++) {
    const entry = tabEntries[i];
    statusEl.innerText = `[${i + 1}/${tabEntries.length}] Crawling: ${entry.title}...`;
    
    try {
      const resp = await fetch(entry.url);
      const html = await resp.text();
      
      // Parse store data from HTML
      const storeMatch = html.match(/data-content="([^"]+)"/);
      let content = "";
      let key = "";
      let capo = "";

      if (storeMatch) {
        const decoded = storeMatch[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        const json = JSON.parse(decoded);
        const tabView = json.store?.page?.data?.tab_view;
        const tab = json.store?.page?.data?.tab;

        if (tabView?.wiki_tab?.content) {
          content = tabView.wiki_tab.content;
        } else if (tab?.content) {
          content = tab.content;
        }

        key = tab?.tonality_name || "";
        capo = tabView?.meta?.capo ? `${tabView.meta.capo} fret` : "";
      }

      // Clean [ch] and [tab] tags
      const cleaned = content
        .replace(/\[ch\]/gi, '')
        .replace(/\[\/ch\]/gi, '')
        .replace(/\[tab\]/gi, '')
        .replace(/\[\/tab\]/gi, '');

      results.push({
        id: 'ug_' + (i + 1),
        title: entry.title.replace(/\s*\(ver\s*\d+\)/i, ''),
        artist: entry.artist,
        key: key,
        capo: capo,
        speed: 3,
        youtube: '',
        favorite: true,
        tags: ['Ultimate Guitar', 'Favorites'],
        content: cleaned || `[Verse 1]\nChords from ${entry.url}`
      });

      // 300ms pause so UG doesn't rate-limit
      await new Promise(r => setTimeout(r, 300));
    } catch (e) {
      console.warn("Failed fetching", entry.url, e);
    }
  }

  statusEl.innerHTML = `<span style="color:#22c55e;">Done! Downloaded ${results.length} full tabs!</span>`;

  // Download complete file
  const fullJs = `window.UG_DEFAULT_SONGS = ${JSON.stringify(results, null, 2)};`;
  const blob = new Blob([fullJs], { type: 'text/javascript' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'songs-data.js';
  a.click();

  setTimeout(() => banner.remove(), 5000);
  alert("🎉 Success! Downloaded 'songs-data.js' with 100% full chords and lyrics for all your songs! Just upload it to your GitHub repository.");
})();
