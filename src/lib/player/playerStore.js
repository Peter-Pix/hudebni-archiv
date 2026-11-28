/**
 * Global player store — single source of truth for audio playback.
 *
 * Architecture:
 *   - One <Audio> element lives here (created lazily in browser).
 *   - State is mutated through `actions` and broadcast via `subscribe`.
 *   - Volume / repeat / shuffle / queue / position persist to localStorage.
 *   - Components read state with `usePlayer` (see usePlayer.js).
 */

const STORAGE_KEY = 'tempo.player.v1';

// ─── State ──────────────────────────────────────────────────────────────────
const initial = {
  queue: [],            // Array<Track> — the active play order (post-shuffle)
  originalQueue: [],    // Array<Track> — unshuffled order, used when shuffle is toggled off
  index: -1,            // current position in `queue`
  history: [],          // Array<Track> — recently played
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  buffered: 0,
  volume: 1,
  muted: false,
  repeat: 'off',        // 'off' | 'one' | 'all'
  shuffle: false,
  isLoading: false,
  isOpen: false,        // player visible at all?
  isMinimized: false,
  queuePanelOpen: false,
};

let state = { ...initial };
const listeners = new Set();
let audio = null;          // HTMLAudioElement
let rafId = null;

function emit() {
  listeners.forEach(l => l(state));
}
function setState(patch) {
  state = { ...state, ...patch };
  emit();
}

// ─── Persistence ────────────────────────────────────────────────────────────
function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    state = {
      ...state,
      volume: p.volume ?? 1,
      muted: p.muted ?? false,
      repeat: p.repeat ?? 'off',
      shuffle: p.shuffle ?? false,
      queue: p.queue ?? [],
      originalQueue: p.originalQueue ?? [],
      index: p.index ?? -1,
      currentTime: p.currentTime ?? 0,
      isOpen: (p.queue?.length ?? 0) > 0,
      isMinimized: p.isMinimized ?? false,
    };
  } catch {}
}
function persist() {
  try {
    const p = {
      volume: state.volume,
      muted: state.muted,
      repeat: state.repeat,
      shuffle: state.shuffle,
      queue: state.queue,
      originalQueue: state.originalQueue,
      index: state.index,
      currentTime: state.currentTime,
      isMinimized: state.isMinimized,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {}
}

// ─── Audio element setup ────────────────────────────────────────────────────
function ensureAudio() {
  if (audio || typeof window === 'undefined') return audio;
  audio = new Audio();
  audio.preload = 'metadata';
  audio.volume = state.muted ? 0 : state.volume;

  audio.addEventListener('play', () => setState({ isPlaying: true }));
  audio.addEventListener('pause', () => setState({ isPlaying: false }));
  audio.addEventListener('loadstart', () => setState({ isLoading: true }));
  audio.addEventListener('canplay', () => setState({ isLoading: false }));
  audio.addEventListener('waiting', () => setState({ isLoading: true }));
  audio.addEventListener('playing', () => setState({ isLoading: false }));
  audio.addEventListener('durationchange', () =>
    setState({ duration: isFinite(audio.duration) ? audio.duration : 0 })
  );
  audio.addEventListener('progress', () => {
    if (audio.buffered.length > 0 && audio.duration) {
      setState({ buffered: audio.buffered.end(audio.buffered.length - 1) });
    }
  });
  audio.addEventListener('ended', handleEnded);
  audio.addEventListener('error', () => {
    setState({ isLoading: false, isPlaying: false });
  });

  // High-resolution time tracking via rAF.
  // NOTE: must go through setState so the state object reference changes —
  // useSyncExternalStore only re-renders when the snapshot reference changes.
  const tick = () => {
    if (audio && !audio.paused) {
      if (Math.abs(audio.currentTime - state.currentTime) > 0.05) {
        setState({ currentTime: audio.currentTime });
      }
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);

  // Periodic position persistence (every 3s while playing)
  setInterval(() => {
    if (state.isPlaying) persist();
  }, 3000);

  return audio;
}

function handleEnded() {
  if (state.repeat === 'one') {
    audio.currentTime = 0;
    audio.play().catch(() => {});
    return;
  }
  actions.next({ auto: true });
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function normalize(track) {
  // Allow callers to pass entity Track objects directly.
  return {
    id: track.id,
    title: track.title,
    audio_file: track.audio_file,
    cover_image: track.cover_image,
    duration_seconds: track.duration_seconds,
    album_id: track.album_id,
    artist: track.artist,
  };
}

function shuffleArray(arr, keepFirst) {
  // Fisher-Yates, optionally pinning element at index 0
  const a = arr.slice();
  const start = keepFirst ? 1 : 0;
  for (let i = a.length - 1; i > start; i--) {
    const j = start + Math.floor(Math.random() * (i - start + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function loadCurrent({ autoplay = true, resumePosition = 0 } = {}) {
  ensureAudio();
  const track = state.queue[state.index];
  if (!track || !track.audio_file) {
    setState({ isPlaying: false, currentTime: 0, duration: 0 });
    return;
  }
  if (audio.src !== track.audio_file) {
    audio.src = track.audio_file;
    audio.load();
    setState({ currentTime: resumePosition, duration: 0, isOpen: true });
    if (resumePosition > 0) {
      const onMeta = () => {
        audio.currentTime = resumePosition;
        audio.removeEventListener('loadedmetadata', onMeta);
      };
      audio.addEventListener('loadedmetadata', onMeta);
    }
  } else {
    // Same source already loaded — keep the current position to avoid A/V desync
    setState({ isOpen: true });
  }
  if (autoplay) {
    audio.play().catch(() => setState({ isPlaying: false }));
  }
  persist();
}

// ─── Public actions ─────────────────────────────────────────────────────────
export const actions = {
  /** Play a single track immediately, replacing the queue. */
  playTrack(track) {
    const t = normalize(track);
    if (!t.audio_file) return;
    setState({
      queue: [t],
      originalQueue: [t],
      index: 0,
    });
    loadCurrent({ autoplay: true });
  },

  /**
   * Play from a list (album / playlist).
   * @param {Array} tracks list of Track entities
   * @param {number} startIndex which one to start with
   */
  playList(tracks, startIndex = 0) {
    const list = tracks.filter(t => t.audio_file).map(normalize);
    if (list.length === 0) return;
    const idx = Math.max(0, Math.min(startIndex, list.length - 1));
    let q = list;
    if (state.shuffle) {
      // Put chosen track first, then shuffle the rest
      const chosen = list[idx];
      const rest = list.filter((_, i) => i !== idx);
      q = [chosen, ...shuffleArray(rest, false)];
      setState({ queue: q, originalQueue: list, index: 0 });
    } else {
      setState({ queue: list, originalQueue: list, index: idx });
    }
    loadCurrent({ autoplay: true });
  },

  togglePlay() {
    ensureAudio();
    if (state.queue.length === 0) return;
    if (audio.src === '' || !audio.src) {
      loadCurrent({ autoplay: true });
      return;
    }
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  },

  pause() {
    if (audio && !audio.paused) audio.pause();
  },

  next({ auto = false } = {}) {
    const { queue, index, repeat, history } = state;
    if (queue.length === 0) return;
    const current = queue[index];
    const newHistory = current ? [current, ...history].slice(0, 50) : history;

    if (index + 1 < queue.length) {
      setState({ index: index + 1, history: newHistory });
      loadCurrent({ autoplay: true });
    } else if (repeat === 'all') {
      setState({ index: 0, history: newHistory });
      loadCurrent({ autoplay: true });
    } else if (auto) {
      // End of queue, repeat off — stop
      setState({ isPlaying: false, history: newHistory });
      if (audio) audio.pause();
    } else {
      // Manual next at end with repeat off → wrap
      setState({ index: 0, history: newHistory });
      loadCurrent({ autoplay: true });
    }
  },

  previous() {
    // If >3s in, restart current
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const { index, queue, repeat } = state;
    if (queue.length === 0) return;
    if (index > 0) {
      setState({ index: index - 1 });
    } else if (repeat === 'all') {
      setState({ index: queue.length - 1 });
    } else {
      audio.currentTime = 0;
      return;
    }
    loadCurrent({ autoplay: true });
  },

  seek(time) {
    ensureAudio();
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min(state.duration || time, time));
    setState({ currentTime: audio.currentTime });
  },

  seekRatio(ratio) {
    if (!state.duration) return;
    actions.seek(state.duration * Math.max(0, Math.min(1, ratio)));
  },

  setVolume(v) {
    const vol = Math.max(0, Math.min(1, v));
    setState({ volume: vol, muted: vol === 0 ? state.muted : false });
    if (audio) audio.volume = state.muted ? 0 : vol;
    persist();
  },

  toggleMute() {
    const m = !state.muted;
    setState({ muted: m });
    if (audio) audio.volume = m ? 0 : state.volume;
    persist();
  },

  toggleRepeat() {
    const order = ['off', 'all', 'one'];
    const next = order[(order.indexOf(state.repeat) + 1) % order.length];
    setState({ repeat: next });
    persist();
  },

  toggleShuffle() {
    const shuffle = !state.shuffle;
    if (shuffle) {
      // Re-shuffle keeping current track at index 0
      const current = state.queue[state.index];
      const rest = state.queue.filter((_, i) => i !== state.index);
      const newQueue = current ? [current, ...shuffleArray(rest, false)] : shuffleArray(state.queue, false);
      setState({
        shuffle: true,
        originalQueue: state.originalQueue.length ? state.originalQueue : state.queue.slice(),
        queue: newQueue,
        index: 0,
      });
    } else {
      // Restore original order, keeping current track playing
      const current = state.queue[state.index];
      const orig = state.originalQueue.length ? state.originalQueue : state.queue;
      const newIdx = current ? Math.max(0, orig.findIndex(t => t.id === current.id)) : 0;
      setState({
        shuffle: false,
        queue: orig,
        index: newIdx,
      });
    }
    persist();
  },

  /** Insert a track right after the current one. */
  playNext(track) {
    const t = normalize(track);
    if (!t.audio_file) return;
    if (state.queue.length === 0) {
      actions.playTrack(track);
      return;
    }
    const q = state.queue.slice();
    q.splice(state.index + 1, 0, t);
    const origQ = state.originalQueue.slice();
    origQ.push(t);
    setState({ queue: q, originalQueue: origQ });
    persist();
  },

  /** Append to end of queue. */
  addToQueue(track) {
    const t = normalize(track);
    if (!t.audio_file) return;
    if (state.queue.length === 0) {
      actions.playTrack(track);
      return;
    }
    setState({
      queue: [...state.queue, t],
      originalQueue: [...state.originalQueue, t],
    });
    persist();
  },

  /** Jump to a specific index in the queue. */
  jumpTo(idx) {
    if (idx < 0 || idx >= state.queue.length) return;
    const current = state.queue[state.index];
    const newHistory = current ? [current, ...state.history].slice(0, 50) : state.history;
    setState({ index: idx, history: newHistory });
    loadCurrent({ autoplay: true });
  },

  removeFromQueue(idx) {
    if (idx < 0 || idx >= state.queue.length) return;
    if (idx === state.index) {
      // Removing currently playing → advance
      const newQueue = state.queue.filter((_, i) => i !== idx);
      const newIndex = Math.min(state.index, newQueue.length - 1);
      setState({ queue: newQueue, index: newIndex });
      if (newQueue.length === 0) {
        if (audio) { audio.pause(); audio.src = ''; }
        setState({ isPlaying: false, isOpen: false, currentTime: 0, duration: 0 });
      } else {
        loadCurrent({ autoplay: state.isPlaying });
      }
    } else {
      const newQueue = state.queue.filter((_, i) => i !== idx);
      const newIndex = idx < state.index ? state.index - 1 : state.index;
      setState({ queue: newQueue, index: newIndex });
    }
    persist();
  },

  reorderQueue(from, to) {
    if (from === to) return;
    const q = state.queue.slice();
    const [moved] = q.splice(from, 1);
    q.splice(to, 0, moved);
    let newIndex = state.index;
    if (from === state.index) newIndex = to;
    else if (from < state.index && to >= state.index) newIndex -= 1;
    else if (from > state.index && to <= state.index) newIndex += 1;
    setState({ queue: q, index: newIndex });
    persist();
  },

  clearQueue() {
    if (audio) { audio.pause(); audio.src = ''; }
    setState({
      queue: [],
      originalQueue: [],
      index: -1,
      isPlaying: false,
      isOpen: false,
      currentTime: 0,
      duration: 0,
    });
    persist();
  },

  toggleMinimize() {
    setState({ isMinimized: !state.isMinimized });
    persist();
  },

  toggleQueuePanel() {
    setState({ queuePanelOpen: !state.queuePanelOpen });
  },

  close() {
    actions.clearQueue();
  },
};

// ─── Subscription API ───────────────────────────────────────────────────────
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getState() {
  return state;
}

// ─── Initialization ─────────────────────────────────────────────────────────
if (typeof window !== 'undefined') {
  loadPersisted();
  // Don't auto-play on restore — wait for user gesture, just rehydrate UI
}