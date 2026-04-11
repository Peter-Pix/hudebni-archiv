/**
 * Audio analysis utilities:
 * - BPM detection via onset energy peaks + tempo histogram
 * - Key detection via chromagram (pitch class profile)
 * - Duration from metadata
 */

export function getAudioDuration(file) {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    audio.addEventListener('loadedmetadata', () => {
      resolve(audio.duration);
      URL.revokeObjectURL(audio.src);
    });
    audio.addEventListener('error', reject);
    audio.src = URL.createObjectURL(file);
  });
}

export async function analyzeAudio(file) {
  return new Promise((resolve, reject) => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioContext = new AudioCtx();
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const buffer = await audioContext.decodeAudioData(e.target.result);
        const bpm = detectBpm(buffer);
        const key = detectKey(buffer);
        audioContext.close();
        resolve({ bpm, key });
      } catch (err) {
        audioContext.close();
        reject(err);
      }
    };

    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// ─── BPM Detection ────────────────────────────────────────────────────────────

function detectBpm(buffer) {
  const sampleRate = buffer.sampleRate;
  const data = buffer.getChannelData(0);

  // Sub-bass band energy (20–150 Hz) via simple difference / onset detection
  const hopSize = Math.floor(sampleRate * 0.01); // 10ms hop
  const windowSize = Math.floor(sampleRate * 0.05); // 50ms window

  const energies = [];
  for (let i = 0; i + windowSize < data.length; i += hopSize) {
    let e = 0;
    for (let j = i; j < i + windowSize; j++) e += data[j] * data[j];
    energies.push(e / windowSize);
  }

  // Onset detection: positive flux
  const flux = [0];
  for (let i = 1; i < energies.length; i++) {
    flux.push(Math.max(0, energies[i] - energies[i - 1]));
  }

  // Dynamic threshold
  const localWindow = 80;
  const threshold = flux.map((_, i) => {
    const start = Math.max(0, i - localWindow);
    const end = Math.min(flux.length, i + localWindow);
    let sum = 0;
    for (let k = start; k < end; k++) sum += flux[k];
    return (sum / (end - start)) * 1.5;
  });

  // Pick peaks above threshold
  const peakTimes = [];
  for (let i = 1; i < flux.length - 1; i++) {
    if (flux[i] > threshold[i] && flux[i] >= flux[i - 1] && flux[i] >= flux[i + 1]) {
      peakTimes.push(i * hopSize / sampleRate);
    }
  }

  if (peakTimes.length < 4) return 120;

  // Build interval histogram (60–200 BPM)
  const histogram = {};
  for (let i = 1; i < peakTimes.length; i++) {
    const interval = peakTimes[i] - peakTimes[i - 1];
    const bpmRaw = 60 / interval;
    // Fold into 60–180 range
    let bpm = bpmRaw;
    while (bpm > 180) bpm /= 2;
    while (bpm < 60) bpm *= 2;
    const rounded = Math.round(bpm);
    histogram[rounded] = (histogram[rounded] || 0) + 1;
  }

  // Smooth histogram
  const smoothed = {};
  Object.entries(histogram).forEach(([k, v]) => {
    const n = parseInt(k);
    smoothed[n] = (smoothed[n] || 0) + v;
    smoothed[n - 1] = (smoothed[n - 1] || 0) + v * 0.5;
    smoothed[n + 1] = (smoothed[n + 1] || 0) + v * 0.5;
  });

  let bestBpm = 120, bestScore = 0;
  Object.entries(smoothed).forEach(([k, v]) => {
    if (v > bestScore) { bestScore = v; bestBpm = parseInt(k); }
  });

  // Refine: weighted average around peak
  let weightedSum = 0, weightSum = 0;
  Object.entries(histogram).forEach(([k, v]) => {
    const diff = Math.abs(parseInt(k) - bestBpm);
    if (diff <= 4) { weightedSum += parseInt(k) * v; weightSum += v; }
  });

  const refined = weightSum > 0 ? weightedSum / weightSum : bestBpm;
  return Math.round(refined * 10) / 10;
}

// ─── Key Detection ─────────────────────────────────────────────────────────────

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Krumhansl-Schmuckler key profiles
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

function detectKey(buffer) {
  const sampleRate = buffer.sampleRate;
  const data = buffer.getChannelData(0);

  // Use middle section of the track (skip intro/outro)
  const startSample = Math.floor(data.length * 0.1);
  const endSample = Math.floor(data.length * 0.9);
  const analysisLength = Math.min(endSample - startSample, sampleRate * 30); // max 30s

  // Build chromagram using FFT-based approach
  // FFT size for ~3Hz resolution
  const fftSize = Math.pow(2, Math.ceil(Math.log2(sampleRate / 2)));
  const actualFftSize = Math.min(fftSize, 32768);

  const chroma = new Array(12).fill(0);
  const hopSize = actualFftSize;
  let frameCount = 0;

  for (let i = startSample; i < startSample + analysisLength - actualFftSize; i += hopSize) {
    const frame = new Float32Array(actualFftSize);
    for (let j = 0; j < actualFftSize; j++) {
      // Hann window
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * j) / (actualFftSize - 1)));
      frame[j] = data[i + j] * w;
    }

    const magnitudes = simpleDFTChroma(frame, sampleRate);
    for (let k = 0; k < 12; k++) chroma[k] += magnitudes[k];
    frameCount++;
  }

  if (frameCount === 0) return 'C Major';

  for (let k = 0; k < 12; k++) chroma[k] /= frameCount;

  // Normalize chroma
  const maxVal = Math.max(...chroma);
  if (maxVal > 0) for (let k = 0; k < 12; k++) chroma[k] /= maxVal;

  // Correlate with key profiles
  let bestKey = 'C Major', bestCorr = -Infinity;

  for (let root = 0; root < 12; root++) {
    const majorCorr = correlate(chroma, rotateProfile(MAJOR_PROFILE, root));
    const minorCorr = correlate(chroma, rotateProfile(MINOR_PROFILE, root));

    if (majorCorr > bestCorr) { bestCorr = majorCorr; bestKey = `${NOTE_NAMES[root]} Major`; }
    if (minorCorr > bestCorr) { bestCorr = minorCorr; bestKey = `${NOTE_NAMES[root]} Minor`; }
  }

  return bestKey;
}

function simpleDFTChroma(frame, sampleRate) {
  const N = frame.length;
  const chroma = new Array(12).fill(0);

  // Map frequency bins to pitch classes
  // Focus on 100Hz–2000Hz range (fundamental pitches)
  const minBin = Math.floor(100 * N / sampleRate);
  const maxBin = Math.floor(2000 * N / sampleRate);

  // Compute DFT magnitudes for key bins only
  for (let bin = minBin; bin <= maxBin; bin++) {
    const freq = bin * sampleRate / N;
    // MIDI note: 69 + 12 * log2(freq/440)
    const midiNote = 69 + 12 * Math.log2(freq / 440);
    const pitchClass = ((Math.round(midiNote) % 12) + 12) % 12;

    // Compute magnitude for this bin (real DFT)
    let re = 0, im = 0;
    const step = Math.max(1, Math.floor(N / 512)); // subsample for speed
    for (let n = 0; n < N; n += step) {
      const angle = (2 * Math.PI * bin * n) / N;
      re += frame[n] * Math.cos(angle);
      im -= frame[n] * Math.sin(angle);
    }
    const mag = Math.sqrt(re * re + im * im);
    chroma[pitchClass] += mag;
  }

  return chroma;
}

function rotateProfile(profile, shift) {
  return profile.map((_, i) => profile[(i - shift + 12) % 12]);
}

function correlate(a, b) {
  const n = a.length;
  const meanA = a.reduce((s, v) => s + v, 0) / n;
  const meanB = b.reduce((s, v) => s + v, 0) / n;
  let num = 0, denA = 0, denB = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - meanA, db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  return denA * denB === 0 ? 0 : num / Math.sqrt(denA * denB);
}