/**
 * AuraTabs - Main Application Logic
 */

// Starter library with popular acoustic/rock classics
const DEFAULT_SONGS = [
  {
    id: 'song_hotel_california',
    title: 'Hotel California',
    artist: 'Eagles',
    key: 'Bm',
    capo: '7th fret',
    speed: 3,
    youtube: 'https://www.youtube.com/watch?v=09839DpTctU',
    favorite: true,
    tags: ['Rock', 'Acoustic', 'Favorites'],
    content: `[Intro]
Am  E7  G  D  F  C  Dm  E7

[Verse 1]
Am                          E7
On a dark desert highway, cool wind in my hair
G                         D
Warm smell of colitas, rising up through the air
F                         C
Up ahead in the distance, I saw a shimmering light
Dm
My head grew heavy and my sight grew dim
E7
I had to stop for the night

[Verse 2]
Am                               E7
There she stood in the doorway; I heard the mission bell
G
And I was thinking to myself
             D
This could be Heaven or this could be Hell
F                           C
Then she lit up a candle and she showed me the way
Dm
There were voices down the corridor,
E7
I thought I heard them say...

[Chorus]
F                          C
Welcome to the Hotel California
        E7                                Am
Such a lovely place (such a lovely place), such a lovely face
F                               C
Plenty of room at the Hotel California
    Dm                                     E7
Any time of year (any time of year) you can find it here`
  },
  {
    id: 'song_stand_by_me',
    title: 'Stand By Me',
    artist: 'Ben E. King',
    key: 'A',
    capo: '2nd fret',
    speed: 3,
    youtube: 'https://www.youtube.com/watch?v=hwZNL7QVJjE',
    favorite: true,
    tags: ['Acoustic', 'Easy', 'Favorites'],
    content: `[Intro]
G   Em   C   D   G

[Verse 1]
             G                      Em
When the night has come and the land is dark
         C           D              G
And the moon is the only light we'll see
       G                         Em
No I won't be afraid, no I won't be afraid
          C            D           G
Just as long as you stand, stand by me

[Chorus]
                 G                  Em
So darling, darling stand by me, oh stand by me
    C         D         G
Oh stand, stand by me, stand by me

[Verse 2]
       G                                Em
If the sky that we look upon should tumble and fall
        C              D             G
Or the mountain should crumble to the sea
        G                        Em
I won't cry, I won't cry, no I won't shed a tear
         C           D             G
Just as long as you stand, stand by me`
  },
  {
    id: 'song_hallelujah',
    title: 'Hallelujah',
    artist: 'Leonard Cohen / Jeff Buckley',
    key: 'C',
    capo: '5th fret',
    speed: 3,
    youtube: 'https://www.youtube.com/watch?v=y8AWFf7EAc4',
    favorite: true,
    tags: ['Acoustic', 'Favorites'],
    content: `[Intro]
C   Am   C   Am

[Verse 1]
     C                Am
I've heard there was a secret chord
     C                   Am
That David played, and it pleased the Lord
    F                G               C       G
But you don't really care for music, do you?
   C                   F           G
It goes like this, the fourth, the fifth
    Am              F
The minor fall, the major lift
    G                E7          Am
The baffled king composing Hallelujah

[Chorus]
      F           Am          F           C    G   C
Hallelujah, Hallelujah, Hallelujah, Hallelu-u-u-u-jah`
  },
  {
    id: 'song_wonderwall',
    title: 'Wonderwall',
    artist: 'Oasis',
    key: 'Em',
    capo: '2nd fret',
    speed: 4,
    youtube: 'https://www.youtube.com/watch?v=6hzrDeceEKc',
    favorite: false,
    tags: ['Rock', 'Acoustic'],
    content: `[Intro]
Em7   G   Dsus4   A7sus4  (x4)

[Verse 1]
Em7            G
Today is gonna be the day
             Dsus4                A7sus4
That they're gonna throw it back to you
Em7             G
By now you should've somehow
        Dsus4             A7sus4
Realized what you gotta do
Em7                  G        Dsus4          A7sus4
I don't believe that anybody feels the way I do
             Cadd9   Dsus4   A7sus4
About you now

[Chorus]
           Cadd9    Em7    G
Because maybe
       Em7                Cadd9     Em7   G
You're gonna be the one that saves me
    Em7     Cadd9    Em7   G
And after all
          Em7    Cadd9    Em7   G   Em7
You're my wonderwall`
  }
];

class AuraTabsApp {
  constructor() {
    this.songs = [];
    this.currentSong = null;
    this.currentFilter = 'all';
    this.searchQuery = '';
    this.transposeSemitones = 0;
    this.fontSize = 15; // in px

    // Auto-scroll variables (Speed level from 0 to 10; max level 10 = 30 px/s)
    this.isScrolling = false;
    this.scrollSpeed = 3; // default speed level (0 to 10 scale)
    this.scrollAnimId = null;
    this.lastScrollTime = null;
    this.wakeLock = null;

    this.initDOM();
    this.loadLibrary();
    this.bindEvents();
    this.initCloudSync();
    this.initPWA();
  }

  initDOM() {
    // Views
    this.libraryView = document.getElementById('library-view');
    this.playerView = document.getElementById('player-view');
    this.btnBack = document.getElementById('btn-back');

    // Search & Filter elements
    this.modeLibraryBtn = document.getElementById('mode-library');
    this.modeOnlineBtn = document.getElementById('mode-online');
    this.btnOnlineSearchGo = document.getElementById('btn-online-search-go');
    this.onlineSearchPanel = document.getElementById('online-search-panel');
    this.onlineSearchStatus = document.getElementById('online-search-status');
    this.onlineResultsContainer = document.getElementById('online-results-container');
    this.libraryFilterBar = document.getElementById('library-filter-bar');
    this.sortBySongBtn = document.getElementById('sort-by-song');
    this.sortByArtistBtn = document.getElementById('sort-by-artist');
    this.alphaIndexRail = document.getElementById('alpha-index-rail');
    this.alphaScrubBubble = document.getElementById('alpha-scrub-bubble');
    this.searchMode = 'library'; // 'library' | 'online'
    this.sortBy = localStorage.getItem('auratabs_sort_by') || 'song'; // 'song' | 'artist'
    this.selectedArtist = null; // When in 'artist' mode and user drills into one artist
    this.alphaBubbleTimer = null;

    this.searchInput = document.getElementById('search-input');
    this.btnClearSearch = document.getElementById('btn-clear-search');
    this.songsContainer = document.getElementById('songs-container');
    this.emptyState = document.getElementById('empty-state');
    this.btnEmptySearchOnline = document.getElementById('btn-empty-search-online');
    this.emptySearchOnlineLabel = document.getElementById('empty-search-online-label');
    this.filterTabs = document.querySelectorAll('.filter-tab');
    this.countAll = document.getElementById('count-all');
    this.countFavs = document.getElementById('count-favs');

    // Player elements
    this.songTitle = document.getElementById('song-title');
    this.songArtist = document.getElementById('song-artist');
    this.songFavBtn = document.getElementById('song-fav-btn');
    this.capoBadge = document.getElementById('capo-badge');
    this.capoValue = document.getElementById('capo-value');
    this.songVerifiedBadge = document.getElementById('song-verified-badge');
    this.btnToggleChordsStrip = document.getElementById('btn-toggle-chords-strip');
    this.songChordsStrip = document.getElementById('song-chords-strip');
    this.songChordsStripList = document.getElementById('song-chords-strip-list');
    this.chordContainer = document.getElementById('chord-sheet-container');
    this.chordContent = document.getElementById('chord-sheet-content');
    this.chordTopBuffer = document.getElementById('chord-top-buffer');
    this.bufferSizeLabel = document.getElementById('buffer-size-label');
    this.btnBufferDecrease = document.getElementById('btn-buffer-decrease');
    this.btnBufferIncrease = document.getElementById('btn-buffer-increase');
    const savedBuf = parseInt(localStorage.getItem('auratabs_buffer_px'), 10);
    this.bufferPx = Number.isFinite(savedBuf) ? Math.min(500, Math.max(0, savedBuf)) : 200;
    this.applyBufferHeight();

    // Floating Hover Chord Tooltip (Desktop Mouseover)
    this.chordHoverTooltip = document.getElementById('chord-hover-tooltip');
    this.hoverChordName = document.getElementById('hover-chord-name');
    this.hoverChordSvg = document.getElementById('hover-chord-svg');
    this.hoverChordFrets = document.getElementById('hover-chord-frets');

    // Controls
    this.transposeVal = document.getElementById('transpose-val');
    this.btnTransposeUp = document.getElementById('btn-transpose-up');
    this.btnTransposeDown = document.getElementById('btn-transpose-down');
    this.btnFontInc = document.getElementById('btn-font-increase');
    this.btnFontDec = document.getElementById('btn-font-decrease');

    // YouTube Drawer
    this.btnToggleYouTube = document.getElementById('btn-toggle-youtube');
    this.youtubeDrawer = document.getElementById('youtube-drawer');
    this.youtubeIframe = document.getElementById('youtube-iframe');
    this.youtubeUrlInput = document.getElementById('youtube-url-input');
    this.btnSaveYtUrl = document.getElementById('btn-save-yt-url');
    this.youtubeExternalLink = document.getElementById('youtube-external-link');

    // Auto-scroll controls
    this.btnToggleScroll = document.getElementById('btn-toggle-scroll');
    this.scrollIconPlay = document.getElementById('scroll-icon-play');
    this.scrollIconPause = document.getElementById('scroll-icon-pause');
    this.speedSlider = document.getElementById('speed-slider');
    this.speedIndicator = document.getElementById('speed-indicator');
    this.scrollPercentage = document.getElementById('scroll-percentage');
    this.scrollStateBadge = document.getElementById('scroll-state-badge');
    this.btnScrollTop = document.getElementById('btn-scroll-top');
    this.btnSpeedSlow = document.getElementById('btn-speed-slow');
    this.btnSpeedMed = document.getElementById('btn-speed-med');
    this.btnSpeedFast = document.getElementById('btn-speed-fast');

    // Modals
    this.ugModal = document.getElementById('ug-modal');
    this.btnImportUg = document.getElementById('btn-import-ug');
    this.btnBannerImport = document.getElementById('btn-banner-import');
    this.btnCloseUgModal = document.getElementById('btn-close-ug-modal');
    this.extractorCode = document.getElementById('extractor-code');
    this.btnCopyExtractorCode = document.getElementById('btn-copy-extractor-code');
    this.ugFileInput = document.getElementById('ug-file-input');
    this.btnFetchUgUrl = document.getElementById('btn-fetch-ug-url');
    this.ugUrlInput = document.getElementById('ug-url-input');
    this.ugRawPaste = document.getElementById('ug-raw-paste');
    this.btnImportRawPaste = document.getElementById('btn-import-raw-paste');

    // Tab buttons in UG modal
    this.tabBtnBookmarklet = document.getElementById('tab-btn-bookmarklet');
    this.tabBtnPaste = document.getElementById('tab-btn-paste');
    this.tabContentBookmarklet = document.getElementById('tab-content-bookmarklet');
    this.tabContentPaste = document.getElementById('tab-content-paste');

    // Song Editor Modal
    this.songEditorModal = document.getElementById('song-editor-modal');
    this.btnAddSong = document.getElementById('btn-add-song');
    this.btnEditSong = document.getElementById('btn-edit-song');
    this.btnCloseEditorModal = document.getElementById('btn-close-editor-modal');
    this.btnCancelEditor = document.getElementById('btn-cancel-editor');
    this.btnSaveSong = document.getElementById('btn-save-song');
    this.btnDeleteSong = document.getElementById('btn-delete-song');
    this.editTitle = document.getElementById('edit-title');
    this.editArtist = document.getElementById('edit-artist');
    this.editKey = document.getElementById('edit-key');
    this.editCapo = document.getElementById('edit-capo');
    this.editSpeed = document.getElementById('edit-speed');
    this.editYoutube = document.getElementById('edit-youtube');
    this.editContent = document.getElementById('edit-content');

    // Chord Diagram Modal
    this.chordDiagramModal = document.getElementById('chord-diagram-modal');
    this.diagramChordName = document.getElementById('diagram-chord-name');
    this.diagramSvgContainer = document.getElementById('diagram-svg-container');
    this.diagramChordFingers = document.getElementById('diagram-chord-fingers');
    this.btnCloseChordDiagram = document.getElementById('btn-close-chord-diagram');

    // Cloud Sync Modal
    this.btnCloudSync = document.getElementById('btn-cloud-sync');
    this.cloudSyncIcon = document.getElementById('cloud-sync-icon');
    this.cloudSyncLabel = document.getElementById('cloud-sync-label');
    this.cloudSyncModal = document.getElementById('cloud-sync-modal');
    this.btnCloseCloudModal = document.getElementById('btn-close-cloud-modal');
    this.cloudAuthSignedOut = document.getElementById('cloud-auth-signed-out');
    this.cloudAuthSignedIn = document.getElementById('cloud-auth-signed-in');
    this.authTabSignin = document.getElementById('auth-tab-signin');
    this.authTabSignup = document.getElementById('auth-tab-signup');
    this.cloudAuthForm = document.getElementById('cloud-auth-form');
    this.authEmail = document.getElementById('auth-email');
    this.authPassword = document.getElementById('auth-password');
    this.cloudAuthError = document.getElementById('cloud-auth-error');
    this.btnAuthSubmit = document.getElementById('btn-auth-submit');
    this.btnAuthReset = document.getElementById('btn-auth-reset');
    this.btnAuthGoogle = document.getElementById('btn-auth-google');
    this.cloudUserEmail = document.getElementById('cloud-user-email');
    this.cloudModalStatus = document.getElementById('cloud-modal-status');
    this.btnCloudForceUpload = document.getElementById('btn-cloud-force-upload');
    this.btnCloudSignout = document.getElementById('btn-cloud-signout');
    this.authMode = 'signin';
    this.speedSyncTimer = null;

    // Toast
    this.toast = document.getElementById('toast');
    this.toastMessage = document.getElementById('toast-message');

    // Populate Bookmarklet Code snippet
    if (this.extractorCode && window.UGImporter) {
      this.extractorCode.value = window.UGImporter.BOOKMARKLET_CODE;
    }
  }

  loadLibrary() {
    const defaultList = window.UG_DEFAULT_SONGS || DEFAULT_SONGS;
    const CURRENT_VERSION = 'v12_online_import_hover_2026';
    const savedVer = localStorage.getItem('auratabs_version');

    if (savedVer !== CURRENT_VERSION) {
      // Force upgrade to the 100% original full Ultimate Guitar chords
      this.songs = [...defaultList];
      localStorage.setItem('auratabs_version', CURRENT_VERSION);
      this.saveLibrary();
    } else {
      const saved = localStorage.getItem('auratabs_songs');
      if (saved) {
        try {
          this.songs = JSON.parse(saved);
        } catch (e) {
          this.songs = [...defaultList];
        }
      } else {
        this.songs = [...defaultList];
        this.saveLibrary();
      }
    }
    this.renderSongsList();
    this.updateCounters();
  }

  saveLibrary() {
    localStorage.setItem('auratabs_songs', JSON.stringify(this.songs));
    this.updateCounters();
  }

  updateCounters() {
    this.countAll.textContent = this.songs.length;
    this.countFavs.textContent = this.songs.filter(s => s.favorite).length;
  }

  bindEvents() {
    // Sync / Refresh Library
    this.btnSyncLibrary = document.getElementById('btn-sync-library');
    if (this.btnSyncLibrary) {
      this.btnSyncLibrary.addEventListener('click', () => {
        localStorage.removeItem('auratabs_songs');
        localStorage.removeItem('auratabs_version');
        this.loadLibrary();
        this.showToast('Library reloaded with latest chords!');
      });
    }

    // Theme Toggle
    this.btnThemeToggle = document.getElementById('btn-theme-toggle');
    if (this.btnThemeToggle) {
      this.btnThemeToggle.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        const isDark = document.documentElement.classList.contains('dark');
        this.btnThemeToggle.innerHTML = `<i data-lucide="${isDark ? 'sun' : 'moon'}" class="w-4 h-4"></i>`;
        lucide.createIcons({ root: this.btnThemeToggle });
      });
    }

    // Navigation
    this.btnBack.addEventListener('click', () => this.showLibraryView());

    // Search Mode Toggle (My Library vs Search Internet)
    const setSearchMode = (mode) => {
      this.searchMode = mode;
      const isOnline = mode === 'online';
      if (this.modeLibraryBtn && this.modeOnlineBtn) {
        this.modeLibraryBtn.className = isOnline
          ? 'px-3.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition-all flex items-center gap-1.5'
          : 'px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white shadow-sm transition-all flex items-center gap-1.5';
        this.modeOnlineBtn.className = isOnline
          ? 'px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white shadow-sm transition-all flex items-center gap-1.5'
          : 'px-3.5 py-1.5 rounded-lg text-slate-400 hover:text-white transition-all flex items-center gap-1.5';
      }
      if (this.btnOnlineSearchGo) {
        this.btnOnlineSearchGo.classList.toggle('hidden', !isOnline);
        this.btnOnlineSearchGo.classList.toggle('flex', isOnline);
      }
      if (this.onlineSearchPanel) this.onlineSearchPanel.classList.toggle('hidden', !isOnline);
      if (this.libraryFilterBar) this.libraryFilterBar.classList.toggle('hidden', isOnline);
      if (this.songsContainer) this.songsContainer.classList.toggle('hidden', isOnline);
      if (this.alphaIndexRail) this.alphaIndexRail.classList.toggle('hidden', isOnline);
      if (this.emptyState && isOnline) this.emptyState.classList.add('hidden');

      this.searchInput.placeholder = isOnline
        ? 'Type any song or artist to search Ultimate Guitar & E-Chords...'
        : 'Search your songs, artists, or chords...';
      if (!isOnline) this.renderSongsList();
      this.searchInput.focus();
    };

    if (this.modeLibraryBtn) this.modeLibraryBtn.addEventListener('click', () => setSearchMode('library'));
    if (this.modeOnlineBtn) this.modeOnlineBtn.addEventListener('click', () => setSearchMode('online'));
    if (this.btnOnlineSearchGo) {
      this.btnOnlineSearchGo.addEventListener('click', () => this.searchOnline(this.searchInput.value.trim()));
    }
    if (this.btnEmptySearchOnline) {
      this.btnEmptySearchOnline.addEventListener('click', () => {
        const q = this.searchInput.value.trim();
        setSearchMode('online');
        if (q) this.searchOnline(q);
      });
    }

    // Search & Filter
    this.searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.toLowerCase().trim();
      this.btnClearSearch.classList.toggle('hidden', !this.searchQuery);
      if (this.searchMode === 'library') {
        this.renderSongsList();
      }
    });

    this.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.searchMode === 'online') {
        e.preventDefault();
        this.searchOnline(this.searchInput.value.trim());
      }
    });

    this.btnClearSearch.addEventListener('click', () => {
      this.searchInput.value = '';
      this.searchQuery = '';
      this.btnClearSearch.classList.add('hidden');
      if (this.searchMode === 'library') {
        this.renderSongsList();
      } else if (this.onlineResultsContainer) {
        this.onlineResultsContainer.innerHTML = '';
      }
    });

    // Sort By Song vs By Artist switcher
    const applySortUI = () => {
      const byArtist = this.sortBy === 'artist';
      if (this.sortBySongBtn && this.sortByArtistBtn) {
        this.sortBySongBtn.className = byArtist
          ? 'px-3 py-1 rounded-lg text-slate-400 hover:text-white transition-all flex items-center gap-1'
          : 'px-3 py-1 rounded-lg bg-indigo-600 text-white transition-all flex items-center gap-1';
        this.sortByArtistBtn.className = byArtist
          ? 'px-3 py-1 rounded-lg bg-indigo-600 text-white transition-all flex items-center gap-1'
          : 'px-3 py-1 rounded-lg text-slate-400 hover:text-white transition-all flex items-center gap-1';
      }
    };
    applySortUI();

    if (this.sortBySongBtn) {
      this.sortBySongBtn.addEventListener('click', () => {
        this.sortBy = 'song';
        this.selectedArtist = null;
        localStorage.setItem('auratabs_sort_by', 'song');
        applySortUI();
        this.renderSongsList();
        this.libraryView.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    if (this.sortByArtistBtn) {
      this.sortByArtistBtn.addEventListener('click', () => {
        this.sortBy = 'artist';
        this.selectedArtist = null;
        localStorage.setItem('auratabs_sort_by', 'artist');
        applySortUI();
        this.renderSongsList();
        this.libraryView.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // Track active letter on A-Z rail during normal library scrolling
    if (this.libraryView) {
      this.libraryView.addEventListener('scroll', () => {
        if (this.searchMode !== 'library') return;
        this.updateActiveAlphaOnScroll();
      }, { passive: true });
    }

    // Touch-scrubbing on A-Z rail (iPhone / iPad)
    if (this.alphaIndexRail) {
      const handleRailTouch = (e) => {
        const touch = e.touches && e.touches[0];
        if (!touch) return;
        const el = document.elementFromPoint(touch.clientX, touch.clientY);
        if (el && el.classList.contains('alpha-index-btn') && !el.classList.contains('disabled')) {
          e.preventDefault();
          const letter = el.dataset.letter;
          if (letter && letter !== this.lastScrubbedLetter) {
            this.lastScrubbedLetter = letter;
            this.jumpToLetter(letter, true, false);
          }
        }
      };
      this.alphaIndexRail.addEventListener('touchstart', handleRailTouch, { passive: false });
      this.alphaIndexRail.addEventListener('touchmove', handleRailTouch, { passive: false });
      this.alphaIndexRail.addEventListener('touchend', () => {
        this.lastScrubbedLetter = null;
      });
    }

    // Toggle Chords Used Strip
    if (this.btnToggleChordsStrip && this.songChordsStrip) {
      this.btnToggleChordsStrip.addEventListener('click', () => {
        this.songChordsStrip.classList.toggle('hidden');
      });
    }

    // Expand / Reduce Top Auto-Scroll Buffer Space
    if (this.btnBufferDecrease) {
      this.btnBufferDecrease.addEventListener('click', (e) => {
        e.stopPropagation();
        this.adjustBufferHeight(-40);
      });
    }
    if (this.btnBufferIncrease) {
      this.btnBufferIncrease.addEventListener('click', (e) => {
        e.stopPropagation();
        this.adjustBufferHeight(40);
      });
    }

    this.filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        this.filterTabs.forEach(t => {
          t.classList.remove('active', 'bg-indigo-600', 'text-white');
          t.classList.add('bg-slate-800/80', 'text-slate-300');
        });
        tab.classList.add('active', 'bg-indigo-600', 'text-white');
        tab.classList.remove('bg-slate-800/80', 'text-slate-300');
        this.currentFilter = tab.dataset.filter;
        this.renderSongsList();
      });
    });

    // Favorite toggle inside player
    this.songFavBtn.addEventListener('click', () => {
      if (!this.currentSong) return;
      this.currentSong.favorite = !this.currentSong.favorite;
      this.currentSong.updatedAt = Date.now();
      this.saveLibrary();
      this.syncSongToCloud(this.currentSong);
      this.updatePlayerFavState();
      this.showToast(this.currentSong.favorite ? 'Added to Favourites ★' : 'Removed from Favourites');
    });

    // Transpose
    this.btnTransposeUp.addEventListener('click', () => this.adjustTranspose(1));
    this.btnTransposeDown.addEventListener('click', () => this.adjustTranspose(-1));

    // Font size
    this.btnFontInc.addEventListener('click', () => {
      this.fontSize = Math.min(26, this.fontSize + 2);
      this.applyFontSize();
    });
    this.btnFontDec.addEventListener('click', () => {
      this.fontSize = Math.max(12, this.fontSize - 2);
      this.applyFontSize();
    });

    // YouTube Drawer
    this.btnToggleYouTube.addEventListener('click', () => {
      this.youtubeDrawer.classList.toggle('hidden');
    });

    this.btnSaveYtUrl.addEventListener('click', () => {
      if (!this.currentSong) return;
      const url = this.youtubeUrlInput.value.trim();
      this.currentSong.youtube = url;
      this.currentSong.updatedAt = Date.now();
      this.saveLibrary();
      this.syncSongToCloud(this.currentSong);
      this.loadYouTubeVideo(url);
      this.showToast('YouTube track saved!');
    });

    // Auto-Scroll Controls
    const handleScrollToggle = (e) => {
      if (e) e.preventDefault();
      this.toggleAutoScroll();
    };
    this.btnToggleScroll.addEventListener('click', handleScrollToggle);
    this.btnToggleScroll.addEventListener('touchend', handleScrollToggle);
    
    // Tap anywhere on chord container to pause if currently scrolling
    this.chordContainer.addEventListener('click', (e) => {
      if (this.isScrolling && !e.target.closest('.chord-badge')) {
        this.stopAutoScroll();
      }
    });

    // Update scroll percentage indicator on manual scroll
    this.chordContainer.addEventListener('scroll', () => {
      this.updateScrollProgress();
    });

    // Speed Slider & Presets
    this.speedSlider.addEventListener('input', (e) => {
      this.setScrollSpeed(parseInt(e.target.value, 10));
    });

    this.btnSpeedSlow.addEventListener('click', () => this.setScrollSpeed(1));
    this.btnSpeedMed.addEventListener('click', () => this.setScrollSpeed(3));
    this.btnSpeedFast.addEventListener('click', () => this.setScrollSpeed(6));

    this.btnScrollTop.addEventListener('click', () => {
      this.stopAutoScroll();
      this.chordContainer.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Keyboard Shortcuts (Spacebar toggle scroll)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
        e.preventDefault();
        this.toggleAutoScroll();
      }
    });

    // UG Importer Modal
    const openUgModal = () => {
      this.ugModal.classList.remove('hidden');
      this.ugModal.classList.add('flex');
    };
    this.btnImportUg.addEventListener('click', openUgModal);
    this.btnBannerImport.addEventListener('click', openUgModal);

    this.btnCloseUgModal.addEventListener('click', () => {
      this.ugModal.classList.add('hidden');
      this.ugModal.classList.remove('flex');
    });

    // Tab switcher in UG Modal
    this.tabBtnBookmarklet.addEventListener('click', () => {
      this.tabBtnBookmarklet.classList.add('border-indigo-500', 'text-indigo-400');
      this.tabBtnBookmarklet.classList.remove('border-transparent', 'text-slate-400');
      this.tabBtnPaste.classList.remove('border-indigo-500', 'text-indigo-400');
      this.tabBtnPaste.classList.add('border-transparent', 'text-slate-400');
      this.tabContentBookmarklet.classList.remove('hidden');
      this.tabContentPaste.classList.add('hidden');
    });

    this.tabBtnPaste.addEventListener('click', () => {
      this.tabBtnPaste.classList.add('border-indigo-500', 'text-indigo-400');
      this.tabBtnPaste.classList.remove('border-transparent', 'text-slate-400');
      this.tabBtnBookmarklet.classList.remove('border-indigo-500', 'text-indigo-400');
      this.tabBtnBookmarklet.classList.add('border-transparent', 'text-slate-400');
      this.tabContentPaste.classList.remove('hidden');
      this.tabContentBookmarklet.classList.add('hidden');
    });

    // Copy Extractor script button
    this.btnCopyExtractorCode.addEventListener('click', () => {
      if (this.extractorCode) {
        navigator.clipboard.writeText(this.extractorCode.value);
        this.showToast('Extractor script copied to clipboard!');
      }
    });

    // UG File Input (.json upload)
    this.ugFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const rawText = (event.target.result || '').replace(/^\uFEFF/, '').trim();
          const songs = JSON.parse(rawText);
          this.importSongsBatch(songs);
        } catch (err) {
          alert('Could not parse JSON file. Please check format.');
        }
      };
      reader.readAsText(file);
    });

    // Raw paste importer
    this.btnImportRawPaste.addEventListener('click', () => {
      const raw = this.ugRawPaste.value.trim();
      if (!raw) return;
      const parsed = window.UGImporter.parseUGTextContent(raw);
      this.importSongsBatch(parsed);
      this.ugRawPaste.value = '';
    });

    // Fetch UG / E-Chords URL handler (live verified import!)
    this.btnFetchUgUrl.addEventListener('click', async () => {
      const url = this.ugUrlInput.value.trim();
      if (!url) return;
      await this.importFromUrl(url, this.btnFetchUgUrl);
      this.ugModal.classList.add('hidden');
      this.ugModal.classList.remove('flex');
      this.ugUrlInput.value = '';
    });

    // Song Editor Modal
    this.btnAddSong.addEventListener('click', () => this.openSongEditor());
    this.btnEditSong.addEventListener('click', () => {
      if (this.currentSong) this.openSongEditor(this.currentSong);
    });
    this.btnCloseEditorModal.addEventListener('click', () => this.closeSongEditor());
    this.btnCancelEditor.addEventListener('click', () => this.closeSongEditor());
    this.btnSaveSong.addEventListener('click', () => this.saveSongFromEditor());
    this.btnDeleteSong.addEventListener('click', () => this.deleteCurrentSong());

    // Chord Diagram Modal Close
    this.btnCloseChordDiagram.addEventListener('click', () => {
      this.chordDiagramModal.classList.add('hidden');
      this.chordDiagramModal.classList.remove('flex');
    });
  }

  // --- RENDERING LIBRARY (A-Z BY SONG OR ARTIST) ---

  getAlphaBucket(str) {
    const clean = String(str || '').trim().replace(/^[^a-zA-Z0-9]+/, '');
    if (!clean) return '#';
    const ch = clean[0].toUpperCase();
    return (ch >= 'A' && ch <= 'Z') ? ch : '#';
  }

  renderSongsList() {
    this.songsContainer.innerHTML = '';

    let filtered = this.songs.filter(song => {
      if (this.currentFilter === 'favorites' && !song.favorite) return false;
      if (this.currentFilter === 'acoustic' && !(song.tags && song.tags.includes('Acoustic'))) return false;
      if (this.currentFilter === 'rock' && !(song.tags && song.tags.includes('Rock'))) return false;
      if (this.currentFilter === 'easy' && !(song.tags && song.tags.includes('Easy'))) return false;

      if (this.searchQuery) {
        const titleMatch = (song.title || '').toLowerCase().includes(this.searchQuery);
        const artistMatch = (song.artist || '').toLowerCase().includes(this.searchQuery);
        const contentMatch = song.content && song.content.toLowerCase().includes(this.searchQuery);
        return titleMatch || artistMatch || contentMatch;
      }
      return true;
    });

    if (filtered.length === 0) {
      this.emptyState.classList.remove('hidden');
      if (this.btnEmptySearchOnline) {
        const q = this.searchInput ? this.searchInput.value.trim() : '';
        if (q.length >= 2) {
          this.btnEmptySearchOnline.classList.remove('hidden');
          if (this.emptySearchOnlineLabel) {
            this.emptySearchOnlineLabel.textContent = `Search Internet for "${q}"`;
          }
        } else {
          this.btnEmptySearchOnline.classList.add('hidden');
        }
      }
      this.renderAlphaRail(new Set());
      return;
    }

    this.emptyState.classList.add('hidden');

    const byArtist = this.sortBy === 'artist';

    // Helper to build a single song card
    const createSongCard = (song) => {
      const card = document.createElement('div');
      card.className = 'group bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-indigo-500/50 rounded-xl p-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md flex flex-col justify-between gap-3 relative';
      const favClass = song.favorite ? 'text-amber-400 fill-amber-400' : 'text-slate-600 hover:text-amber-400';

      card.innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="font-bold text-slate-100 group-hover:text-indigo-300 transition-colors truncate text-sm sm:text-base">${song.title}</h3>
            <p class="text-xs text-indigo-400 font-medium truncate mt-0.5">${song.artist}</p>
          </div>
          <button class="btn-card-fav p-1.5 -mr-1.5 -mt-1.5 rounded-lg transition-colors z-10" data-id="${song.id}">
            <i data-lucide="star" class="w-4 h-4 ${favClass}"></i>
          </button>
        </div>

        <div class="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/60">
          <div class="flex items-center gap-2">
            ${song.key ? `<span class="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-indigo-300 font-semibold">Key: ${song.key}</span>` : ''}
            ${song.capo ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px]">Capo ${song.capo}</span>` : ''}
          </div>
          ${song.youtube ? `
            <span class="flex items-center gap-1 text-[11px] text-red-400 font-medium">
              <i data-lucide="youtube" class="w-3.5 h-3.5"></i> Video
            </span>` : ''}
        </div>
      `;

      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-card-fav')) {
          e.stopPropagation();
          song.favorite = !song.favorite;
          song.updatedAt = Date.now();
          this.saveLibrary();
          this.syncSongToCloud(song);
          this.renderSongsList();
          this.showToast(song.favorite ? 'Added to Favourites ★' : 'Removed from Favourites');
          return;
        }
        this.openSong(song);
      });
      return card;
    };

    // VIEW MODE B: BY ARTIST -> Artist Directory (A-Z) OR Selected Artist's Songs
    if (byArtist) {
      // Group songs by normalized artist name
      const artistMap = new Map();
      filtered.forEach(song => {
        const artistName = (song.artist || 'Unknown Artist').trim();
        const key = artistName.toLowerCase();
        if (!artistMap.has(key)) {
          artistMap.set(key, { name: artistName, songs: [] });
        }
        artistMap.get(key).songs.push(song);
      });

      // If user clicked an Artist, show that Artist's songs with a Back to Artists bar
      if (this.selectedArtist) {
        const entry = artistMap.get(this.selectedArtist.toLowerCase());
        if (!entry) {
          this.selectedArtist = null;
        } else {
          entry.songs.sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base', numeric: true }));

          const headerBar = document.createElement('div');
          headerBar.className = 'flex items-center justify-between gap-3 bg-slate-900 border border-indigo-500/40 rounded-xl p-3.5 shadow-sm';
          headerBar.innerHTML = `
            <div class="flex items-center gap-3 min-w-0">
              <button id="btn-back-to-artists" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors flex-shrink-0">
                <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> All Artists
              </button>
              <div class="min-w-0">
                <h3 class="font-bold text-slate-100 text-sm sm:text-base truncate">${entry.name}</h3>
                <p class="text-[11px] text-indigo-400">${entry.songs.length} ${entry.songs.length === 1 ? 'song' : 'songs'}</p>
              </div>
            </div>
          `;
          headerBar.querySelector('#btn-back-to-artists').addEventListener('click', () => {
            this.selectedArtist = null;
            this.renderSongsList();
          });
          this.songsContainer.appendChild(headerBar);

          const grid = document.createElement('div');
          grid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3';
          entry.songs.forEach(song => grid.appendChild(createSongCard(song)));
          this.songsContainer.appendChild(grid);

          // Hide A-Z rail while viewing a single artist's songs
          if (this.alphaIndexRail) this.alphaIndexRail.classList.add('hidden');
          lucide.createIcons({ root: this.songsContainer });
          return;
        }
      }

      // Otherwise show Alphabetical A-Z list of unique Artists
      const artists = Array.from(artistMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true })
      );

      const artistGroups = new Map();
      artists.forEach(artistObj => {
        const letter = this.getAlphaBucket(artistObj.name);
        if (!artistGroups.has(letter)) artistGroups.set(letter, []);
        artistGroups.get(letter).push(artistObj);
      });

      const orderedLetters = Array.from(artistGroups.keys()).sort((a, b) => {
        if (a === '#') return -1;
        if (b === '#') return 1;
        return a.localeCompare(b);
      });

      orderedLetters.forEach(letter => {
        const groupArtists = artistGroups.get(letter);
        const section = document.createElement('div');
        section.className = 'alpha-group space-y-2.5';
        section.id = `alpha-group-${letter === '#' ? 'NUM' : letter}`;
        section.dataset.letter = letter;

        const header = document.createElement('div');
        header.className = 'alpha-group-header bg-slate-950/85 border-b border-slate-800/80 py-1.5 px-1 flex items-center justify-between';
        header.innerHTML = `
          <div class="flex items-center gap-2">
            <span class="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 font-black font-mono text-sm flex items-center justify-center">${letter}</span>
            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Artists — ${letter}</span>
          </div>
          <span class="text-[11px] font-mono text-slate-500">${groupArtists.length}</span>
        `;
        section.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5';

        groupArtists.forEach(artistObj => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'w-full text-left group bg-slate-900 hover:bg-slate-800/80 border border-slate-800 hover:border-indigo-500/50 rounded-xl px-4 py-3.5 transition-all duration-150 flex items-center justify-between gap-3 shadow-sm';
          card.innerHTML = `
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-full bg-indigo-600/15 border border-indigo-500/30 text-indigo-300 font-bold text-sm flex items-center justify-center flex-shrink-0">
                ${artistObj.name.charAt(0).toUpperCase()}
              </div>
              <div class="min-w-0">
                <h3 class="font-bold text-slate-100 group-hover:text-indigo-300 transition-colors truncate text-sm">${artistObj.name}</h3>
                <p class="text-[11px] text-slate-400 mt-0.5">${artistObj.songs.length} ${artistObj.songs.length === 1 ? 'song' : 'songs'}</p>
              </div>
            </div>
            <i data-lucide="chevron-right" class="w-4 h-4 text-slate-500 group-hover:text-indigo-400 flex-shrink-0 transition-transform group-hover:translate-x-0.5"></i>
          `;
          card.addEventListener('click', () => {
            this.selectedArtist = artistObj.name;
            this.renderSongsList();
            this.libraryView.scrollTo({ top: 0, behavior: 'smooth' });
          });
          grid.appendChild(card);
        });

        section.appendChild(grid);
        this.songsContainer.appendChild(section);
      });

      this.renderAlphaRail(new Set(orderedLetters));
      this.updateActiveAlphaOnScroll();
      lucide.createIcons({ root: this.songsContainer });
      return;
    }

    // VIEW MODE A: BY SONG -> Alphabetical A-Z grouped by Song Title
    filtered.sort((a, b) => {
      const cmp = (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base', numeric: true });
      if (cmp !== 0) return cmp;
      return (a.artist || '').localeCompare(b.artist || '', undefined, { sensitivity: 'base', numeric: true });
    });

    const groups = new Map();
    filtered.forEach(song => {
      const letter = this.getAlphaBucket(song.title);
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter).push(song);
    });

    const orderedLetters = Array.from(groups.keys()).sort((a, b) => {
      if (a === '#') return -1;
      if (b === '#') return 1;
      return a.localeCompare(b);
    });

    orderedLetters.forEach(letter => {
      const groupSongs = groups.get(letter);
      const section = document.createElement('div');
      section.className = 'alpha-group space-y-2.5';
      section.id = `alpha-group-${letter === '#' ? 'NUM' : letter}`;
      section.dataset.letter = letter;

      const header = document.createElement('div');
      header.className = 'alpha-group-header bg-slate-950/85 border-b border-slate-800/80 py-1.5 px-1 flex items-center justify-between';
      header.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 font-black font-mono text-sm flex items-center justify-center">${letter}</span>
          <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Songs — ${letter}</span>
        </div>
        <span class="text-[11px] font-mono text-slate-500">${groupSongs.length}</span>
      `;
      section.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3';
      groupSongs.forEach(song => grid.appendChild(createSongCard(song)));

      section.appendChild(grid);
      this.songsContainer.appendChild(section);
    });

    this.renderAlphaRail(new Set(orderedLetters));
    this.updateActiveAlphaOnScroll();
    lucide.createIcons({ root: this.songsContainer });
  }

  renderAlphaRail(availableSet) {
    if (!this.alphaIndexRail) return;
    const letters = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
    this.alphaIndexRail.innerHTML = '';

    letters.forEach(letter => {
      const btn = document.createElement('button');
      const hasSongs = availableSet.has(letter);
      btn.type = 'button';
      btn.dataset.letter = letter;
      btn.textContent = letter;
      btn.className = `alpha-index-btn${hasSongs ? '' : ' disabled'}`;
      if (hasSongs) {
        btn.title = `Jump to ${letter}`;
        btn.addEventListener('click', () => this.jumpToLetter(letter, true, true));
      } else {
        btn.disabled = true;
      }
      this.alphaIndexRail.appendChild(btn);
    });

    const shouldHide = this.searchMode !== 'library' || !this.playerView.classList.contains('hidden');
    this.alphaIndexRail.classList.toggle('hidden', shouldHide);
  }

  jumpToLetter(letter, showBubble = true, smooth = true) {
    const targetId = `alpha-group-${letter === '#' ? 'NUM' : letter}`;
    const el = document.getElementById(targetId);
    if (!el || !this.libraryView) return;

    const topOffset = el.offsetTop - 8;
    this.libraryView.scrollTo({ top: Math.max(0, topOffset), behavior: smooth ? 'smooth' : 'auto' });
    this.highlightAlphaButton(letter);

    if (showBubble && this.alphaScrubBubble) {
      this.alphaScrubBubble.textContent = letter;
      this.alphaScrubBubble.classList.add('visible');
      if (this.alphaBubbleTimer) clearTimeout(this.alphaBubbleTimer);
      this.alphaBubbleTimer = setTimeout(() => {
        this.alphaScrubBubble.classList.remove('visible');
      }, 650);
    }
  }

  highlightAlphaButton(letter) {
    if (!this.alphaIndexRail) return;
    this.alphaIndexRail.querySelectorAll('.alpha-index-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.letter === letter);
    });
  }

  updateActiveAlphaOnScroll() {
    if (!this.libraryView || !this.songsContainer) return;
    const groups = this.songsContainer.querySelectorAll('.alpha-group');
    if (groups.length === 0) return;

    const scrollTop = this.libraryView.scrollTop + 40;
    let activeLetter = groups[0].dataset.letter;
    for (const g of groups) {
      if (g.offsetTop <= scrollTop) {
        activeLetter = g.dataset.letter;
      } else {
        break;
      }
    }
    this.highlightAlphaButton(activeLetter);
  }

  // --- OPEN & VIEW SONG ---

  openSong(song) {
    this.currentSong = song;
    this.transposeSemitones = 0;
    this.transposeVal.textContent = '0';
    this.scrollSpeed = (song.speed !== undefined && song.speed <= 10) ? song.speed : 3;
    this.speedSlider.value = this.scrollSpeed;
    this.speedIndicator.textContent = this.scrollSpeed;

    this.songTitle.textContent = song.title;
    this.songArtist.textContent = song.artist;
    this.updatePlayerFavState();

    if (song.capo) {
      this.capoBadge.classList.remove('hidden');
      this.capoValue.textContent = song.capo;
    } else {
      this.capoBadge.classList.add('hidden');
    }

    // Configure YouTube track
    this.loadYouTubeVideo(song.youtube);

    // Render Chords & Lyrics
    this.renderChordSheet();

    // Switch View
    this.libraryView.classList.add('hidden');
    if (this.alphaIndexRail) this.alphaIndexRail.classList.add('hidden');
    this.playerView.classList.remove('hidden');
    this.btnBack.classList.remove('hidden');

    // Reset scroll & request wake lock
    this.stopAutoScroll();
    this.chordContainer.scrollTop = 0;
    this.requestWakeLock();
    this.updateScrollProgress();

    // Update Lucide icons
    lucide.createIcons({ root: this.playerView });
  }

  showLibraryView() {
    this.stopAutoScroll();
    this.releaseWakeLock();
    this.playerView.classList.add('hidden');
    this.btnBack.classList.add('hidden');
    this.libraryView.classList.remove('hidden');
    if (this.alphaIndexRail && this.searchMode === 'library') {
      this.alphaIndexRail.classList.remove('hidden');
    }
    this.renderSongsList();
  }

  updatePlayerFavState() {
    if (!this.currentSong) return;
    const isFav = this.currentSong.favorite;
    const starIcon = this.songFavBtn.querySelector('i');
    if (starIcon) {
      if (isFav) {
        starIcon.classList.add('text-amber-400', 'fill-amber-400');
        starIcon.classList.remove('text-slate-500');
      } else {
        starIcon.classList.remove('text-amber-400', 'fill-amber-400');
        starIcon.classList.add('text-slate-500');
      }
    }
  }

  // --- CHORD RENDERING, HOVER DIAGRAMS & TRANSPOSITION ---

  renderChordSheet() {
    if (!this.currentSong) return;
    this.hideChordHoverTooltip();
    const rawContent = this.currentSong.content || '';
    const lines = rawContent.split('\n');
    let html = '';
    const uniqueChords = new Set();
    let chordLineCount = 0;

    lines.forEach(line => {
      const trimmed = line.trim();

      // Section Header e.g. [Chorus], [Verse 1]
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        const sectionName = trimmed.slice(1, -1);
        html += `<div class="section-header">${sectionName}</div>\n`;
        return;
      }

      // Comment or metadata line
      if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
        html += `<div class="comment-line">${line}</div>\n`;
        return;
      }

      // Check if line is blank, chords, or lyrics
      if (!trimmed) {
        html += `<div class="tab-line blank-line"></div>\n`;
      } else if (this.isChordLine(line)) {
        chordLineCount++;
        html += `<div class="tab-line chord-line">${this.formatChordLine(line, uniqueChords)}</div>\n`;
      } else {
        html += `<div class="tab-line lyric-line text-slate-200">${line}</div>\n`;
      }
    });

    this.chordContent.innerHTML = html;
    this.applyFontSize();

    // Update Verified Arrangement badge
    if (this.songVerifiedBadge) {
      const isVerified = chordLineCount >= 2 && uniqueChords.size >= 2;
      if (isVerified) {
        this.songVerifiedBadge.classList.remove('hidden');
        this.songVerifiedBadge.title = `Verified arrangement (${uniqueChords.size} unique chords, ${chordLineCount} chord lines)`;
      } else {
        this.songVerifiedBadge.classList.add('hidden');
      }
    }

    // Update Chords Used Strip (Ultimate Guitar style)
    this.renderChordsUsedStrip(Array.from(uniqueChords));

    // Attach desktop hover tooltip + mobile/desktop click listeners to all chord badges
    this.chordContent.querySelectorAll('.chord-badge').forEach(badge => {
      badge.addEventListener('mouseenter', () => {
        if (window.matchMedia('(hover: hover)').matches) {
          this.showChordHoverTooltip(badge, badge.dataset.chord);
        }
      });
      badge.addEventListener('mouseleave', () => {
        this.hideChordHoverTooltip();
      });
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        this.hideChordHoverTooltip();
        const chordName = badge.dataset.chord;
        this.openChordDiagram(chordName);
      });
    });
  }

  renderChordsUsedStrip(chords) {
    if (!this.songChordsStripList) return;
    this.songChordsStripList.innerHTML = '';
    if (!chords || chords.length === 0) {
      if (this.songChordsStrip) this.songChordsStrip.classList.add('hidden');
      return;
    }
    chords.forEach(chordName => {
      const card = document.createElement('div');
      card.className = 'chord-strip-card';
      card.innerHTML = `
        <span class="text-xs font-bold font-mono text-indigo-300 mb-0.5">${chordName}</span>
        ${window.AuraChords.renderChordSVG(chordName, { compact: true })}
      `;
      card.addEventListener('click', () => this.openChordDiagram(chordName));
      this.songChordsStripList.appendChild(card);
    });
  }

  showChordHoverTooltip(anchorEl, chordName) {
    if (!this.chordHoverTooltip || !chordName) return;
    this.hoverChordName.textContent = chordName;
    this.hoverChordSvg.innerHTML = window.AuraChords.renderChordSVG(chordName, { compact: true });
    const data = window.AuraChords.getChordData(chordName);
    this.hoverChordFrets.textContent = data && data.frets
      ? data.frets.map(f => f === -1 ? 'x' : f).join(' ')
      : '';

    this.chordHoverTooltip.classList.add('visible');

    // Position cleanly above the hovered chord (or below if near top of viewport)
    const rect = anchorEl.getBoundingClientRect();
    const tipRect = this.chordHoverTooltip.getBoundingClientRect();
    let left = rect.left + (rect.width / 2) - (tipRect.width / 2);
    left = Math.max(10, Math.min(window.innerWidth - tipRect.width - 10, left));

    let top = rect.top - tipRect.height - 10;
    if (top < 10) {
      top = rect.bottom + 10;
    }
    this.chordHoverTooltip.style.left = `${left}px`;
    this.chordHoverTooltip.style.top = `${top}px`;
  }

  hideChordHoverTooltip() {
    if (this.chordHoverTooltip) {
      this.chordHoverTooltip.classList.remove('visible');
    }
  }

  isChordLine(line) {
    if (!line.trim()) return false;
    // Ignore ASCII guitar tab staff lines
    if (/^[eBGDAE]\|[-0-9hHpPbBrRsS\/\\~x|()\s]+$/.test(line.trim())) return false;
    const tokens = line.trim().split(/\s+/);
    if (tokens.length === 0) return false;

    const chordRegex = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M|[0-9]|[#b])*(?:[\/-][A-G][#b]?)?$/;
    let chordCount = 0;

    for (const token of tokens) {
      const cleanToken = token.replace(/^[|(]+|[|)]+$/g, '');
      if (cleanToken && chordRegex.test(cleanToken)) {
        chordCount++;
      }
    }

    return (chordCount >= 1 && (chordCount / tokens.length) >= 0.5) || chordCount >= 2;
  }

  formatChordLine(line, collectorSet = null) {
    const chordRegex = /(^|[\s|(])([A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M|[0-9]|[#b])*(?:[\/-][A-G][#b]?)?)(?=$|[\s|)])/g;
    
    return line.replace(chordRegex, (full, prefix, chord) => {
      const transposed = window.AuraChords.transposeChord(chord, this.transposeSemitones);
      if (collectorSet) collectorSet.add(transposed);
      return `${prefix}<span class="chord-badge" data-chord="${transposed}">${transposed}</span>`;
    });
  }

  // --- ONLINE INTERNET SEARCH & VERIFIED IMPORT ---

  getApiBase() {
    // Use relative /api when hosted on Vercel or localhost; fallback to deployed Vercel backend from GitHub Pages
    const host = window.location.hostname;
    if (host.includes('vercel.app') || host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
    return window.AURATABS_API_BASE || 'https://auratabs-rezavirtual-2633.vercel.app';
  }

  normalizeForMatch(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/\(ver\s*\d+\)/gi, '')
      .replace(/\(malaysia\)/gi, '')
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  findSavedSongMatch(title, artist) {
    const normTitle = this.normalizeForMatch(title);
    const normArtist = this.normalizeForMatch(artist);
    if (!normTitle) return null;
    return this.songs.find((s) => {
      const sTitle = this.normalizeForMatch(s.title);
      const sArtist = this.normalizeForMatch(s.artist);
      if (sTitle !== normTitle) return false;
      if (!normArtist || !sArtist) return true;
      return sArtist === normArtist || sArtist.includes(normArtist) || normArtist.includes(sArtist);
    }) || null;
  }

  async searchOnline(query) {
    if (!query || query.length < 2) {
      this.showToast('Enter at least 2 characters to search online');
      return;
    }
    if (!this.onlineResultsContainer || !this.onlineSearchStatus) return;

    this.onlineSearchStatus.innerHTML = `<span class="text-indigo-400">Checking your saved list &amp; searching Ultimate Guitar / E-Chords for "${query}"...</span>`;
    this.onlineResultsContainer.innerHTML = '';

    // 1. Immediately check if matching songs already exist in the user's saved library
    const qNorm = this.normalizeForMatch(query);
    const qTokens = qNorm.split(' ').filter(t => t.length >= 2);
    const localMatches = this.songs.filter((s) => {
      const combined = this.normalizeForMatch(`${s.title} ${s.artist}`);
      if (combined.includes(qNorm)) return true;
      return qTokens.length > 0 && qTokens.every(tok => combined.includes(tok));
    }).slice(0, 6);

    const renderLocalMatchesBanner = () => {
      if (localMatches.length === 0) return;
      const banner = document.createElement('div');
      banner.className = 'md:col-span-2 bg-emerald-500/10 border border-emerald-500/35 rounded-xl p-3.5 space-y-2';
      banner.innerHTML = `
        <div class="flex items-center gap-2 text-xs font-semibold text-emerald-300">
          <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-400 flex-shrink-0"></i>
          <span>Already available in your saved list (${localMatches.length} ${localMatches.length === 1 ? 'song' : 'songs'}):</span>
        </div>
        <div class="flex flex-wrap gap-2" id="online-local-matches-list"></div>
      `;
      const list = banner.querySelector('#online-local-matches-list');
      localMatches.forEach((savedSong) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'px-2.5 py-1.5 rounded-lg bg-slate-900/90 hover:bg-emerald-600/25 border border-emerald-500/40 text-xs text-slate-100 flex items-center gap-1.5 transition-colors';
        pill.innerHTML = `<span class="font-semibold">${savedSong.title}</span> <span class="text-slate-400">· ${savedSong.artist}</span>`;
        pill.addEventListener('click', () => this.openSong(savedSong));
        list.appendChild(pill);
      });
      this.onlineResultsContainer.appendChild(banner);
      lucide.createIcons({ root: banner });
    };

    try {
      const resp = await fetch(`${this.getApiBase()}/api/search?q=${encodeURIComponent(query)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Search failed');

      renderLocalMatchesBanner();

      const results = data.results || [];
      if (results.length === 0) {
        this.onlineSearchStatus.textContent = localMatches.length > 0
          ? `Found ${localMatches.length} matching song(s) in your saved list (no additional online results).`
          : `No chord sheets found for "${query}". Try a different song title or artist.`;
        return;
      }

      const savedNote = localMatches.length > 0
        ? ` <span class="text-emerald-400 font-semibold">• Already available in your saved list!</span>`
        : '';
      this.onlineSearchStatus.innerHTML = `Found <b>${results.length}</b> chord sheets from ${(data.sources || ['Internet']).join(', ')}.${savedNote}`;

      results.forEach((item) => {
        const existingSaved = this.findSavedSongMatch(item.title, item.artist);
        const card = document.createElement('div');
        card.className = existingSaved
          ? 'bg-slate-900 border border-emerald-500/40 hover:border-emerald-400/70 rounded-xl p-4 flex items-center justify-between gap-3 transition-all'
          : 'bg-slate-900 border border-slate-800 hover:border-indigo-500/50 rounded-xl p-4 flex items-center justify-between gap-3 transition-all';
        const ratingStr = item.rating ? `★ ${item.rating.toFixed(1)} (${item.votes || 0})` : '';
        card.innerHTML = `
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h4 class="font-bold text-slate-100 text-sm truncate">${item.title}</h4>
              ${existingSaved ? `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold whitespace-nowrap">✓ Available in Saved List</span>` : ''}
            </div>
            <p class="text-xs text-indigo-400 truncate mt-0.5">${item.artist}</p>
            <div class="flex items-center gap-2 mt-1 text-[10px] text-slate-400 flex-wrap">
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">${item.source}</span>
              ${item.tonality ? `<span class="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 font-mono">Key: ${item.tonality}</span>` : ''}
              ${ratingStr ? `<span>${ratingStr}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            ${existingSaved
              ? `<button class="btn-open-saved-item px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap shadow-sm transition-colors">Open Saved</button>
                 <button class="btn-import-online-item px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold whitespace-nowrap transition-colors" title="Replace saved chords with this version">Update</button>`
              : `<button class="btn-import-online-item px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap shadow-sm transition-colors">Import &amp; Verify</button>`}
          </div>
        `;
        const openBtn = card.querySelector('.btn-open-saved-item');
        if (openBtn && existingSaved) {
          openBtn.addEventListener('click', () => this.openSong(existingSaved));
        }
        const importBtn = card.querySelector('.btn-import-online-item');
        if (importBtn) {
          importBtn.addEventListener('click', () => this.importFromUrl(item.url, importBtn));
        }
        this.onlineResultsContainer.appendChild(card);
      });
    } catch (err) {
      renderLocalMatchesBanner();
      this.onlineSearchStatus.innerHTML = `<span class="text-red-400">Online search error: ${err.message}</span>`;
    }
  }

  async importFromUrl(url, triggerBtn = null) {
    let origText = '';
    if (triggerBtn) {
      origText = triggerBtn.textContent;
      triggerBtn.disabled = true;
      triggerBtn.textContent = 'Verifying...';
    }
    try {
      const resp = await fetch(`${this.getApiBase()}/api/import?url=${encodeURIComponent(url)}`);
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Import failed');

      const song = data.song;
      const ver = data.verification || {};

      // Check for duplicate title+artist; update if exists, otherwise add to top
      const existingIdx = this.songs.findIndex(
        s => s.title.toLowerCase() === song.title.toLowerCase() && s.artist.toLowerCase() === song.artist.toLowerCase()
      );
      if (existingIdx !== -1) {
        song.id = this.songs[existingIdx].id;
        this.songs[existingIdx] = song;
      } else {
        this.songs.unshift(song);
      }

      this.saveLibrary();
      this.syncSongToCloud(song);
      this.renderSongsList();
      this.showToast(ver.verified
        ? `Imported & Verified "${song.title}" (${ver.chordsUsed?.length || 0} chords) ✓`
        : `Imported "${song.title}"`);
      this.openSong(song);
    } catch (err) {
      this.showToast('Import failed: ' + (err.message || 'Unknown error'));
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = origText;
      }
    }
  }

  adjustTranspose(delta) {
    this.transposeSemitones += delta;
    this.transposeVal.textContent = (this.transposeSemitones > 0 ? '+' : '') + this.transposeSemitones;
    this.renderChordSheet();
  }

  applyFontSize() {
    this.chordContainer.style.fontSize = `${this.fontSize}px`;
  }

  adjustBufferHeight(deltaPx) {
    this.bufferPx = Math.min(500, Math.max(0, this.bufferPx + deltaPx));
    localStorage.setItem('auratabs_buffer_px', String(this.bufferPx));
    this.applyBufferHeight();
  }

  applyBufferHeight() {
    if (this.chordTopBuffer) {
      this.chordTopBuffer.style.height = `${Math.max(36, this.bufferPx)}px`;
    }
    if (this.bufferSizeLabel) {
      this.bufferSizeLabel.textContent = `${this.bufferPx}px`;
    }
  }

  // --- CHORD DIAGRAM POPUP ---

  openChordDiagram(chordName) {
    this.diagramChordName.textContent = chordName;
    const svg = window.AuraChords.renderChordSVG(chordName);
    this.diagramSvgContainer.innerHTML = svg;

    const data = window.AuraChords.getChordData(chordName);
    if (data && data.frets) {
      const fretStr = data.frets.map(f => f === -1 ? 'x' : f).join(' ');
      this.diagramChordFingers.textContent = `Strings (E A D G B e): ${fretStr}`;
    } else {
      this.diagramChordFingers.textContent = 'Fretboard guide';
    }

    this.chordDiagramModal.classList.remove('hidden');
    this.chordDiagramModal.classList.add('flex');
    lucide.createIcons({ root: this.chordDiagramModal });
  }

  // --- AUTO-SCROLL ENGINE ---

  toggleAutoScroll() {
    if (this.isScrolling) {
      this.stopAutoScroll();
    } else {
      this.startAutoScroll();
    }
  }

  startAutoScroll() {
    this.isScrolling = true;
    document.body.classList.add('is-scrolling');
    this.scrollIconPlay.classList.add('hidden');
    this.scrollIconPause.classList.remove('hidden');

    this.scrollStateBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Scrolling`;
    this.scrollStateBadge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300';

    this.currentScrollPos = this.chordContainer.scrollTop;
    this.lastScrollTime = performance.now();
    this.scrollAnimId = requestAnimationFrame(this.scrollStep.bind(this));
    this.requestWakeLock();
  }

  stopAutoScroll() {
    this.isScrolling = false;
    document.body.classList.remove('is-scrolling');
    this.scrollIconPlay.classList.remove('hidden');
    this.scrollIconPause.classList.add('hidden');

    this.scrollStateBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-slate-500"></span> Paused`;
    this.scrollStateBadge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-400';

    if (this.scrollAnimId) {
      cancelAnimationFrame(this.scrollAnimId);
      this.scrollAnimId = null;
    }
  }

  scrollStep(currentTime) {
    if (!this.isScrolling) return;

    if (!this.lastScrollTime) {
      this.lastScrollTime = currentTime;
    }

    const delta = Math.min(0.1, (currentTime - this.lastScrollTime) / 1000);
    this.lastScrollTime = currentTime;

    // Calculate distance to scroll based on speed level (0-10 scale where 10 = 30 px/s)
    const pxPerSecond = this.scrollSpeed * 3.0;
    const pxToScroll = pxPerSecond * delta;
    
    // Maintain fractional position to avoid iOS Safari integer rounding bug
    if (isNaN(this.currentScrollPos) || Math.abs(this.currentScrollPos - this.chordContainer.scrollTop) > 10) {
      this.currentScrollPos = this.chordContainer.scrollTop;
    }
    this.currentScrollPos += pxToScroll;
    this.chordContainer.scrollTop = this.currentScrollPos;

    this.updateScrollProgress();

    // Check if reached bottom
    const maxScroll = this.chordContainer.scrollHeight - this.chordContainer.clientHeight;
    if (maxScroll > 15 && this.chordContainer.scrollTop >= maxScroll - 4) {
      this.stopAutoScroll();
      this.showToast('Reached end of song 🎵');
      return;
    }

    this.scrollAnimId = requestAnimationFrame(this.scrollStep.bind(this));
  }

  setScrollSpeed(speed) {
    this.scrollSpeed = Math.min(10, Math.max(0, parseInt(speed, 10) || 0));
    this.speedSlider.value = this.scrollSpeed;
    this.speedIndicator.textContent = this.scrollSpeed;
    if (this.currentSong) {
      this.currentSong.speed = this.scrollSpeed;
      this.currentSong.updatedAt = Date.now();
      this.saveLibrary();
      // Debounce cloud writes while dragging slider
      if (this.speedSyncTimer) clearTimeout(this.speedSyncTimer);
      const songRef = this.currentSong;
      this.speedSyncTimer = setTimeout(() => {
        this.syncSongToCloud(songRef);
      }, 600);
    }
  }

  updateScrollProgress() {
    const maxScroll = this.chordContainer.scrollHeight - this.chordContainer.clientHeight;
    if (maxScroll <= 0) {
      this.scrollPercentage.textContent = '0%';
      return;
    }
    const percent = Math.min(100, Math.round((this.chordContainer.scrollTop / maxScroll) * 100));
    this.scrollPercentage.textContent = `${percent}%`;
  }

  // --- YOUTUBE INTEGRATION ---

  loadYouTubeVideo(urlOrId) {
    this.youtubeUrlInput.value = urlOrId || '';
    const btnYt = this.btnToggleYouTube;
    const iframeWrapper = document.getElementById('youtube-iframe-wrapper');

    const videoId = this.extractYouTubeId(urlOrId);

    if (videoId) {
      this.youtubeIframe.src = `https://www.youtube.com/embed/${videoId}?enablejsapi=1`;
      this.youtubeExternalLink.href = `https://www.youtube.com/watch?v=${videoId}`;
      this.youtubeExternalLink.innerHTML = `<i data-lucide="sparkles" class="w-3.5 h-3.5 text-amber-400"></i> Open in App / Premium PiP <i data-lucide="external-link" class="w-3 h-3"></i>`;
      this.youtubeExternalLink.classList.remove('opacity-50', 'pointer-events-none');
      if (iframeWrapper) iframeWrapper.classList.remove('hidden');

      // YouTube button active style
      btnYt.innerHTML = `<i data-lucide="youtube" class="w-4 h-4 text-red-500"></i> <span class="hidden sm:inline">YouTube</span>`;
      btnYt.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-500/30 text-xs font-semibold transition-all';
      btnYt.title = 'Watch / Listen on YouTube';
    } else {
      // Cannot Find state
      this.youtubeIframe.src = '';
      this.youtubeExternalLink.href = '#';
      this.youtubeExternalLink.innerHTML = `<span class="text-amber-400 font-semibold">Cannot Find</span>`;
      this.youtubeExternalLink.classList.add('opacity-50', 'pointer-events-none');
      if (iframeWrapper) iframeWrapper.classList.add('hidden');

      // YouTube button "Cannot Find" style
      btnYt.innerHTML = `<i data-lucide="youtube" class="w-4 h-4 text-slate-500"></i> <span class="text-xs text-amber-400 font-medium">Cannot Find</span>`;
      btnYt.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700 text-xs font-medium transition-all';
      btnYt.title = 'Cannot Find video on YouTube';
    }

    lucide.createIcons({ root: btnYt });
    lucide.createIcons({ root: this.youtubeDrawer });
  }

  extractYouTubeId(url) {
    if (!url) return null;
    if (url.length === 11 && !url.includes('/') && !url.includes('?')) return url;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? match[1] : null;
  }

  // --- WAKE LOCK API (Keep iPad & iPhone screen on while playing) ---

  async requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch (err) {
      console.log('Wake Lock request error:', err);
    }
  }

  releaseWakeLock() {
    if (this.wakeLock) {
      this.wakeLock.release().then(() => {
        this.wakeLock = null;
      });
    }
  }

  // --- SONG EDITOR MODAL ---

  openSongEditor(songToEdit = null) {
    this.editingSongId = songToEdit ? songToEdit.id : null;
    const isEditing = !!songToEdit;

    document.getElementById('editor-modal-title').textContent = isEditing ? 'Edit Chord Tab' : 'Add New Chord Tab';
    this.btnDeleteSong.classList.toggle('hidden', !isEditing);

    this.editTitle.value = songToEdit ? songToEdit.title : '';
    this.editArtist.value = songToEdit ? songToEdit.artist : '';
    this.editKey.value = songToEdit ? (songToEdit.key || '') : '';
    this.editCapo.value = songToEdit ? (songToEdit.capo || '') : '';
    this.editSpeed.value = songToEdit ? ((songToEdit.speed !== undefined && songToEdit.speed <= 10) ? songToEdit.speed : 3) : 3;
    this.editYoutube.value = songToEdit ? (songToEdit.youtube || '') : '';
    this.editContent.value = songToEdit ? (songToEdit.content || '') : '';

    this.songEditorModal.classList.remove('hidden');
    this.songEditorModal.classList.add('flex');
    this.editTitle.focus();
  }

  closeSongEditor() {
    this.songEditorModal.classList.add('hidden');
    this.songEditorModal.classList.remove('flex');
  }

  saveSongFromEditor() {
    const title = this.editTitle.value.trim();
    const artist = this.editArtist.value.trim();
    const content = this.editContent.value.trim();

    if (!title || !artist || !content) {
      alert('Please fill in Title, Artist, and Chords content.');
      return;
    }

    const rawSpeed = Number(this.editSpeed.value);
    const parsedSpeed = (!isNaN(rawSpeed) && rawSpeed >= 0 && rawSpeed <= 10) ? Math.round(rawSpeed) : 3;

    let savedSong = null;
    if (this.editingSongId) {
      // Update existing
      const song = this.songs.find(s => s.id === this.editingSongId);
      if (song) {
        song.title = title;
        song.artist = artist;
        song.key = this.editKey.value.trim();
        song.capo = this.editCapo.value.trim();
        song.speed = parsedSpeed;
        song.youtube = this.editYoutube.value.trim();
        song.content = content;
        song.updatedAt = Date.now();
        savedSong = song;
        if (this.currentSong && this.currentSong.id === song.id) {
          this.openSong(song);
        }
      }
    } else {
      // Add new
      const newSong = {
        id: 'song_' + Date.now(),
        title,
        artist,
        key: this.editKey.value.trim(),
        capo: this.editCapo.value.trim(),
        speed: parsedSpeed,
        youtube: this.editYoutube.value.trim(),
        content,
        favorite: true,
        tags: ['Custom', 'Favorites'],
        updatedAt: Date.now()
      };
      this.songs.unshift(newSong);
      savedSong = newSong;
    }

    this.saveLibrary();
    if (savedSong) this.syncSongToCloud(savedSong);
    this.renderSongsList();
    this.closeSongEditor();
    this.showToast('Tab saved successfully!');
  }

  deleteCurrentSong() {
    if (!this.editingSongId) return;
    if (!confirm('Are you sure you want to delete this tab?')) return;

    const deletedId = this.editingSongId;
    this.songs = this.songs.filter(s => s.id !== deletedId);
    this.saveLibrary();
    if (window.AuraCloudSync) {
      window.AuraCloudSync.deleteSong(deletedId);
    }
    this.closeSongEditor();
    this.showLibraryView();
    this.showToast('Tab deleted.');
  }

  // --- UG BATCH IMPORT ---

  importSongsBatch(importedList) {
    if (!Array.isArray(importedList) || importedList.length === 0) {
      alert('No valid songs found in the import.');
      return;
    }

    let addedCount = 0;
    const newlyAdded = [];
    importedList.forEach(item => {
      if (item.title && (item.content || item.url)) {
        // Prevent duplicate IDs
        const existing = this.songs.find(s => s.title.toLowerCase() === item.title.toLowerCase() && s.artist.toLowerCase() === (item.artist || '').toLowerCase());
        if (!existing) {
          const newSong = {
            id: 'ug_' + Date.now() + Math.random().toString(36).substr(2, 4),
            title: item.title,
            artist: item.artist || 'Ultimate Guitar',
            key: item.key || '',
            capo: item.capo || '',
            speed: (item.speed !== undefined && item.speed <= 10) ? item.speed : 3,
            youtube: item.youtube || '',
            content: item.content || `[Verse 1]\n${item.title}\nVisit: ${item.url || ''}`,
            favorite: true,
            tags: ['Ultimate Guitar', 'Favorites'],
            updatedAt: Date.now()
          };
          this.songs.unshift(newSong);
          newlyAdded.push(newSong);
          addedCount++;
        }
      }
    });

    this.saveLibrary();
    if (newlyAdded.length > 0 && window.AuraCloudSync) {
      window.AuraCloudSync.syncManySongs(newlyAdded);
    }
    this.renderSongsList();
    this.ugModal.classList.add('hidden');
    this.ugModal.classList.remove('flex');
    this.showToast(`Imported ${addedCount} songs from Ultimate Guitar! 🎉`);
  }

  // --- CLOUD SYNC INTEGRATION ---

  syncSongToCloud(song) {
    if (window.AuraCloudSync && window.AuraCloudSync.user && song) {
      window.AuraCloudSync.syncSong(song);
    }
  }

  initCloudSync() {
    if (!this.btnCloudSync) return;

    const openCloudModal = () => {
      this.cloudSyncModal.classList.remove('hidden');
      this.cloudSyncModal.classList.add('flex');
      this.cloudAuthError.classList.add('hidden');
      lucide.createIcons({ root: this.cloudSyncModal });
    };
    const closeCloudModal = () => {
      this.cloudSyncModal.classList.add('hidden');
      this.cloudSyncModal.classList.remove('flex');
    };

    this.btnCloudSync.addEventListener('click', openCloudModal);
    this.btnCloseCloudModal.addEventListener('click', closeCloudModal);

    // Switch Sign In / Create Account tabs
    const setAuthMode = (mode) => {
      this.authMode = mode;
      this.cloudAuthError.classList.add('hidden');
      if (mode === 'signin') {
        this.authTabSignin.classList.add('border-indigo-500', 'text-indigo-400');
        this.authTabSignin.classList.remove('border-transparent', 'text-slate-400');
        this.authTabSignup.classList.remove('border-indigo-500', 'text-indigo-400');
        this.authTabSignup.classList.add('border-transparent', 'text-slate-400');
        this.btnAuthSubmit.textContent = 'Sign In & Sync';
      } else {
        this.authTabSignup.classList.add('border-indigo-500', 'text-indigo-400');
        this.authTabSignup.classList.remove('border-transparent', 'text-slate-400');
        this.authTabSignin.classList.remove('border-indigo-500', 'text-indigo-400');
        this.authTabSignin.classList.add('border-transparent', 'text-slate-400');
        this.btnAuthSubmit.textContent = 'Create Account & Sync';
      }
    };
    this.authTabSignin.addEventListener('click', () => setAuthMode('signin'));
    this.authTabSignup.addEventListener('click', () => setAuthMode('signup'));

    const showAuthError = (msg) => {
      this.cloudAuthError.textContent = msg;
      this.cloudAuthError.classList.remove('hidden');
    };

    // Email/Password Submit
    this.cloudAuthForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!window.AuraCloudSync) {
        showAuthError('Cloud sync module is still loading. Please wait a second and try again.');
        return;
      }
      const email = this.authEmail.value.trim();
      const password = this.authPassword.value;
      this.cloudAuthError.classList.add('hidden');
      this.btnAuthSubmit.disabled = true;
      const origText = this.btnAuthSubmit.textContent;
      this.btnAuthSubmit.textContent = 'Connecting...';
      try {
        if (this.authMode === 'signin') {
          await window.AuraCloudSync.signInEmail(email, password);
          this.showToast('Signed in! Cloud sync active ☁️');
        } else {
          await window.AuraCloudSync.signUpEmail(email, password);
          this.showToast('Account created! Syncing your tabs ☁️');
        }
        this.authPassword.value = '';
        closeCloudModal();
      } catch (err) {
        const code = err.code || '';
        if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
          showAuthError('Invalid email or password. If this is your first time, switch to "Create Account".');
        } else if (code === 'auth/email-already-in-use') {
          showAuthError('An account with this email already exists. Switch to "Sign In".');
        } else {
          showAuthError(err.message || 'Authentication failed.');
        }
      } finally {
        this.btnAuthSubmit.disabled = false;
        this.btnAuthSubmit.textContent = origText;
      }
    });

    // Forgot Password
    this.btnAuthReset.addEventListener('click', async () => {
      const email = this.authEmail.value.trim();
      if (!email) {
        showAuthError('Enter your email address first, then click Forgot password.');
        return;
      }
      try {
        await window.AuraCloudSync.resetPassword(email);
        this.showToast('Password reset email sent!');
      } catch (err) {
        showAuthError(err.message || 'Could not send reset email.');
      }
    });

    // Google Sign-In
    this.btnAuthGoogle.addEventListener('click', async () => {
      if (!window.AuraCloudSync) return;
      this.cloudAuthError.classList.add('hidden');
      try {
        await window.AuraCloudSync.signInGoogle();
        this.showToast('Signed in with Google! ☁️');
        closeCloudModal();
      } catch (err) {
        if (err.code === 'auth/unauthorized-domain') {
          showAuthError('Google Sign-In needs this domain authorized. Use Email & Password above instead.');
        } else if (err.code !== 'auth/popup-closed-by-user') {
          showAuthError(err.message || 'Google Sign-In failed. Try Email & Password above.');
        }
      }
    });

    // Force Upload Local Library
    this.btnCloudForceUpload.addEventListener('click', async () => {
      if (!window.AuraCloudSync || !window.AuraCloudSync.user) return;
      try {
        await window.AuraCloudSync.forceUploadAllLocal(this.songs);
        this.showToast(`Pushed ${this.songs.length} songs to cloud!`);
      } catch (err) {
        this.showToast('Upload failed: ' + (err.message || 'Error'));
      }
    });

    // Sign Out
    this.btnCloudSignout.addEventListener('click', async () => {
      if (!window.AuraCloudSync) return;
      await window.AuraCloudSync.logout();
      this.showToast('Signed out of Cloud Sync');
      closeCloudModal();
    });

    const connectCloud = () => {
      if (!window.AuraCloudSync) return;
      window.AuraCloudSync.init({
        onAuth: (user) => {
          if (user) {
            this.cloudAuthSignedOut.classList.add('hidden');
            this.cloudAuthSignedIn.classList.remove('hidden');
            this.cloudUserEmail.textContent = user.email || user.displayName || 'Signed In';
          } else {
            this.cloudAuthSignedIn.classList.add('hidden');
            this.cloudAuthSignedOut.classList.remove('hidden');
          }
          lucide.createIcons({ root: this.cloudSyncModal });
        },
        onStatusChange: (state, detail) => {
          if (this.cloudModalStatus) this.cloudModalStatus.textContent = detail || state;
          if (state === 'synced') {
            this.btnCloudSync.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition-all';
            this.btnCloudSync.innerHTML = `<i data-lucide="cloud" class="w-4 h-4 text-emerald-400"></i><span class="hidden sm:inline">Synced</span>`;
          } else if (state === 'syncing') {
            this.btnCloudSync.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition-all';
            this.btnCloudSync.innerHTML = `<i data-lucide="refresh-cw" class="w-4 h-4 animate-spin text-indigo-400"></i><span class="hidden sm:inline">Syncing</span>`;
          } else if (state === 'error') {
            this.btnCloudSync.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 text-xs font-semibold transition-all';
            this.btnCloudSync.innerHTML = `<i data-lucide="cloud-off" class="w-4 h-4 text-red-400"></i><span class="hidden sm:inline">Sync Error</span>`;
          } else {
            this.btnCloudSync.className = 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition-all';
            this.btnCloudSync.innerHTML = `<i data-lucide="cloud-off" class="w-4 h-4 text-slate-400"></i><span class="hidden sm:inline">Cloud Sync</span>`;
          }
          lucide.createIcons({ root: this.btnCloudSync });
        },
        onRemoteSongs: (remoteSongs) => {
          if (!Array.isArray(remoteSongs) || remoteSongs.length === 0) return;
          this.songs = remoteSongs;
          this.saveLibrary();
          this.renderSongsList();
          // If currently viewing a song that was updated on another device, refresh metadata cleanly
          if (this.currentSong) {
            const updated = this.songs.find(s => s.id === this.currentSong.id);
            if (updated) {
              this.currentSong = updated;
              this.updatePlayerFavState();
            }
          }
        }
      });
    };

    if (window.AuraCloudSync) {
      connectCloud();
    } else {
      window.addEventListener('auratabs:cloud-ready', connectCloud, { once: true });
    }
  }

  // --- NOTIFICATION TOAST ---

  showToast(message) {
    this.toastMessage.textContent = message;
    this.toast.classList.remove('opacity-0', 'pointer-events-none');
    this.toast.classList.add('opacity-100');

    setTimeout(() => {
      this.toast.classList.remove('opacity-100');
      this.toast.classList.add('opacity-0', 'pointer-events-none');
    }, 2500);
  }

  // --- PWA INITIALIZATION ---

  initPWA() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      });
    }
  }
}

// Instantiate App
document.addEventListener('DOMContentLoaded', () => {
  window.AuraTabs = new AuraTabsApp();
});
