// Singleton audio manager — one track plays at a time, supports queue + loop
let currentAudio = null;
let currentUrl = null;
let loopMode = 'none'; // 'none' | 'all' | 'single'
let queue = []; // array of { url, title }
let queueIndex = -1;
const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify(url, playing) {
  listeners.forEach(fn => fn({ url, playing }));
}

export function getCurrentUrl() { return currentUrl; }
export function getCurrentTime() { return currentAudio ? currentAudio.currentTime : 0; }
export function getLoopMode() { return loopMode; }

export function setLoopMode(mode) {
  loopMode = mode;
  if (currentAudio) {
    currentAudio.loop = (mode === 'single');
  }
}

export function setQueue(tracks, startIndex = 0) {
  queue = tracks;
  queueIndex = startIndex;
  if (queue[queueIndex]) {
    playAudio(queue[queueIndex].url, handleEnded);
  }
}

function handleEnded() {
  if (loopMode === 'single') return; // handled by audio.loop
  if (queue.length === 0) { currentUrl = null; currentAudio = null; return; }
  const next = queueIndex + 1;
  if (next < queue.length) {
    queueIndex = next;
    _play(queue[queueIndex].url, handleEnded);
  } else if (loopMode === 'all') {
    queueIndex = 0;
    _play(queue[queueIndex].url, handleEnded);
  } else {
    notify(currentUrl, false);
    currentUrl = null;
    currentAudio = null;
    queue = [];
    queueIndex = -1;
  }
}

function _play(url, onEnded) {
  if (currentAudio) { currentAudio.pause(); notify(currentUrl, false); }
  currentAudio = new Audio(url);
  window.__amAudio = currentAudio; // expose for player UI
  currentUrl = url;
  currentAudio.loop = (loopMode === 'single');
  currentAudio.onended = () => {
    if (currentAudio && !currentAudio.loop) {
      notify(url, false);
      if (onEnded) onEnded();
    }
  };
  currentAudio.play();
  notify(url, true);
}

export function playAudio(url, onEnded) {
  if (currentAudio && currentUrl === url) {
    if (currentAudio.paused) { currentAudio.play(); notify(url, true); }
    else { currentAudio.pause(); notify(url, false); }
    return;
  }
  _play(url, onEnded || handleEnded);
}

export function playNext() {
  if (queue.length === 0) return;
  queueIndex = (queueIndex + 1) % queue.length;
  _play(queue[queueIndex].url, handleEnded);
}

export function playPrev() {
  if (queue.length === 0) return;
  queueIndex = (queueIndex - 1 + queue.length) % queue.length;
  _play(queue[queueIndex].url, handleEnded);
}

export function getCurrentQueueItem() {
  return queue[queueIndex] || null;
}

export function getQueue() { return queue; }
export function getQueueIndex() { return queueIndex; }

export function stopAll() {
  if (currentAudio) {
    currentAudio.pause();
    notify(currentUrl, false);
    currentAudio = null;
    currentUrl = null;
    window.__amAudio = null;
  }
  queue = [];
  queueIndex = -1;
}

export function isPlaying(url) {
  return currentUrl === url && currentAudio && !currentAudio.paused;
}