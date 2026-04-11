// Singleton audio manager — ensures only one track plays at a time
let currentAudio = null;
let currentUrl = null;
const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify(url, playing) {
  listeners.forEach(fn => fn({ url, playing }));
}

export function playAudio(url, onEnded) {
  if (currentAudio && currentUrl === url) {
    // toggle
    if (currentAudio.paused) {
      currentAudio.play();
      notify(url, true);
    } else {
      currentAudio.pause();
      notify(url, false);
    }
    return;
  }
  // stop previous
  if (currentAudio) {
    currentAudio.pause();
    notify(currentUrl, false);
  }
  currentAudio = new Audio(url);
  currentUrl = url;
  currentAudio.onended = () => {
    notify(url, false);
    currentUrl = null;
    currentAudio = null;
    if (onEnded) onEnded();
  };
  currentAudio.play();
  notify(url, true);
}

export function stopAll() {
  if (currentAudio) {
    currentAudio.pause();
    notify(currentUrl, false);
    currentAudio = null;
    currentUrl = null;
  }
}

export function isPlaying(url) {
  return currentUrl === url && currentAudio && !currentAudio.paused;
}