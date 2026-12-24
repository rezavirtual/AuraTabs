/**
 * AuraTabs - Firebase Cloud Sync (Auth + Cloud Firestore)
 * Real-time cross-device sync for iPhone, iPad, and Desktop
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDoc,
  getDocs,
  onSnapshot,
  writeBatch
} from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyDFa_LqyX9PKN1mo9x7jrK6QSamlIe0wp8",
  authDomain: "auratabs-rezavirtual.firebaseapp.com",
  projectId: "auratabs-rezavirtual",
  storageBucket: "auratabs-rezavirtual.firebasestorage.app",
  messagingSenderId: "1068992829768",
  appId: "1:1068992829768:web:502606cf482bb188d3fb7d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

function sanitizeSongForFirestore(song) {
  const id = String(song.id || ('song_' + Date.now())).slice(0, 128);
  const title = String(song.title || 'Untitled').trim().slice(0, 300) || 'Untitled';
  const artist = String(song.artist || 'Unknown Artist').trim().slice(0, 300);
  const content = String(song.content || '').slice(0, 100000);
  const speedNum = Number(song.speed);
  const speed = Number.isFinite(speedNum) ? Math.min(10, Math.max(0, Math.round(speedNum))) : 3;
  const favorite = Boolean(song.favorite);

  const payload = {
    id,
    title,
    artist,
    content,
    favorite,
    speed,
    key: String(song.key || '').slice(0, 40),
    capo: String(song.capo || '').slice(0, 60),
    youtube: String(song.youtube || '').slice(0, 500),
    url: String(song.url || '').slice(0, 500),
    tags: Array.isArray(song.tags)
      ? song.tags.slice(0, 20).map(t => String(t).slice(0, 60))
      : [],
    updatedAt: Number(song.updatedAt) || Date.now()
  };
  return payload;
}

class CloudSyncManager {
  constructor() {
    this.user = null;
    this.unsubscribeSongs = null;
    this.isSyncing = false;
    this.listeners = {
      onAuth: null,
      onRemoteSongs: null,
      onStatusChange: null
    };
  }

  init(callbacks) {
    this.listeners = { ...this.listeners, ...callbacks };

    onAuthStateChanged(auth, async (user) => {
      this.user = user;
      if (this.unsubscribeSongs) {
        this.unsubscribeSongs();
        this.unsubscribeSongs = null;
      }

      if (this.listeners.onAuth) {
        this.listeners.onAuth(user);
      }

      if (user) {
        await this.startRealtimeSync(user);
      } else {
        this.setStatus('offline');
      }
    });
  }

  setStatus(state, detail = '') {
    if (this.listeners.onStatusChange) {
      this.listeners.onStatusChange(state, detail);
    }
  }

  async signInEmail(email, password) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  }

  async signUpEmail(email, password) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user;
  }

  async signInGoogle() {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  }

  async resetPassword(email) {
    await sendPasswordResetEmail(auth, email);
  }

  async logout() {
    if (this.unsubscribeSongs) {
      this.unsubscribeSongs();
      this.unsubscribeSongs = null;
    }
    await signOut(auth);
  }

  async startRealtimeSync(user) {
    try {
      this.setStatus('syncing', 'Connecting to cloud...');
      const songsCol = collection(db, 'users', user.uid, 'songs');
      const metaRef = doc(db, 'users', user.uid, 'meta', 'sync');

      const CLOUD_SEED_VERSION = 'v20_merged_rz666';
      const metaSnap = await getDoc(metaRef);
      const existingSnap = await getDocs(songsCol);

      const normKey = (t, a) =>
        `${String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '')}|${String(a || '').toLowerCase().replace(/[^a-z0-9]/g, '')}`;

      if (!metaSnap.exists() && existingSnap.empty) {
        // First-time seed: upload entire local library
        const localSongs = (window.AuraTabs && Array.isArray(window.AuraTabs.songs))
          ? window.AuraTabs.songs
          : (window.UG_DEFAULT_SONGS || []);

        if (localSongs.length > 0) {
          this.setStatus('syncing', `Uploading ${localSongs.length} songs...`);
          await this.uploadBatchSongs(user.uid, localSongs, CLOUD_SEED_VERSION);
        }
      } else if (metaSnap.data()?.version !== CLOUD_SEED_VERSION) {
        // One-time incremental merge of newly imported songs (e.g. from rz666@yahoo.com) into existing Cloud Sync account
        const existingKeys = new Set();
        existingSnap.forEach((d) => {
          const s = d.data();
          existingKeys.add(normKey(s.title, s.artist));
        });
        const defaultSongs = window.UG_DEFAULT_SONGS || [];
        const missingSongs = defaultSongs.filter((s) => !existingKeys.has(normKey(s.title, s.artist)));

        if (missingSongs.length > 0) {
          this.setStatus('syncing', `Syncing ${missingSongs.length} new songs to cloud...`);
          await this.uploadBatchSongs(user.uid, missingSongs, CLOUD_SEED_VERSION, existingSnap.size + missingSongs.length);
        } else {
          await setDoc(metaRef, { version: CLOUD_SEED_VERSION, lastSyncedAt: Date.now() }, { merge: true });
        }
      }

      // Subscribe to real-time updates across all devices
      this.unsubscribeSongs = onSnapshot(songsCol, (snapshot) => {
        const remoteSongs = [];
        snapshot.forEach((docSnap) => {
          remoteSongs.push(docSnap.data());
        });

        // Sort consistently: favorites first, then by updatedAt desc or title
        remoteSongs.sort((a, b) => {
          const ua = a.updatedAt || 0;
          const ub = b.updatedAt || 0;
          if (ub !== ua) return ub - ua;
          return (a.title || '').localeCompare(b.title || '');
        });

        this.setStatus('synced', `${remoteSongs.length} songs synced`);
        if (this.listeners.onRemoteSongs) {
          this.listeners.onRemoteSongs(remoteSongs);
        }
      }, (error) => {
        console.error('Firestore snapshot error:', error);
        this.setStatus('error', error.message || 'Sync error');
      });
    } catch (err) {
      console.error('Cloud sync startup error:', err);
      this.setStatus('error', err.message || 'Sync failed');
    }
  }

  async uploadBatchSongs(uid, songs, version = 'v20_merged_rz666', totalCountOverride = null) {
    const CHUNK_SIZE = 400; // Firestore writeBatch limit is 500
    for (let i = 0; i < songs.length; i += CHUNK_SIZE) {
      const chunk = songs.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((song) => {
        const clean = sanitizeSongForFirestore(song);
        const ref = doc(db, 'users', uid, 'songs', clean.id);
        batch.set(ref, clean, { merge: true });
      });
      await batch.commit();
    }

    const metaRef = doc(db, 'users', uid, 'meta', 'sync');
    await setDoc(metaRef, {
      seeded: true,
      lastSyncedAt: Date.now(),
      songCount: totalCountOverride !== null ? totalCountOverride : songs.length,
      version
    }, { merge: true });
  }

  async syncSong(song) {
    if (!this.user || !song) return;
    try {
      this.setStatus('syncing', 'Saving...');
      const clean = sanitizeSongForFirestore({ ...song, updatedAt: Date.now() });
      const ref = doc(db, 'users', this.user.uid, 'songs', clean.id);
      await setDoc(ref, clean, { merge: true });
      this.setStatus('synced', 'Saved to cloud');
    } catch (err) {
      console.error('Failed to sync song:', err);
      this.setStatus('error', 'Save failed');
    }
  }

  async syncManySongs(songs) {
    if (!this.user || !Array.isArray(songs) || songs.length === 0) return;
    try {
      this.setStatus('syncing', `Syncing ${songs.length} songs...`);
      await this.uploadBatchSongs(this.user.uid, songs);
      this.setStatus('synced', `${songs.length} songs uploaded`);
    } catch (err) {
      console.error('Failed to batch sync songs:', err);
      this.setStatus('error', 'Batch sync failed');
    }
  }

  async deleteSong(songId) {
    if (!this.user || !songId) return;
    try {
      this.setStatus('syncing', 'Deleting...');
      const ref = doc(db, 'users', this.user.uid, 'songs', String(songId));
      await deleteDoc(ref);
      this.setStatus('synced', 'Deleted from cloud');
    } catch (err) {
      console.error('Failed to delete song from cloud:', err);
      this.setStatus('error', 'Delete failed');
    }
  }

  async forceUploadAllLocal(songs) {
    if (!this.user) throw new Error('Not signed in');
    await this.syncManySongs(songs);
  }
}

window.AuraCloudSync = new CloudSyncManager();
window.dispatchEvent(new CustomEvent('auratabs:cloud-ready'));
