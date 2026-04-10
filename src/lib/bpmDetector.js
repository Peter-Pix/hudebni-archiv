export async function detectBpm(file) {
  return new Promise((resolve, reject) => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const buffer = await audioContext.decodeAudioData(e.target.result);
        const channelData = buffer.getChannelData(0);
        const sampleRate = buffer.sampleRate;

        // Low-pass filter to focus on bass/kick drum
        const filteredData = lowPassFilter(channelData, sampleRate);
        
        // Detect peaks (onsets)
        const peaks = detectPeaks(filteredData, sampleRate);
        
        // Calculate BPM from peak intervals
        const bpm = calculateBpmFromPeaks(peaks, sampleRate);
        
        audioContext.close();
        resolve(Math.round(bpm * 10) / 10); // Round to 1 decimal
      } catch (err) {
        audioContext.close();
        reject(err);
      }
    };
    
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

function lowPassFilter(data, sampleRate) {
  const filtered = new Float32Array(data.length);
  const RC = 1.0 / (2 * Math.PI * 150); // 150Hz cutoff
  const dt = 1.0 / sampleRate;
  const alpha = dt / (RC + dt);
  
  filtered[0] = data[0];
  for (let i = 1; i < data.length; i++) {
    filtered[i] = filtered[i - 1] + alpha * (data[i] - filtered[i - 1]);
  }
  return filtered;
}

function detectPeaks(data, sampleRate) {
  const peaks = [];
  const windowSize = Math.floor(sampleRate * 0.1); // 100ms windows
  const threshold = 1.3;
  
  // Calculate energy in windows
  const energies = [];
  for (let i = 0; i < data.length - windowSize; i += windowSize) {
    let energy = 0;
    for (let j = i; j < i + windowSize; j++) {
      energy += data[j] * data[j];
    }
    energies.push({ energy, index: i });
  }
  
  // Find peaks above local average
  for (let i = 1; i < energies.length - 1; i++) {
    const localAvg = (energies[i - 1].energy + energies[i].energy + energies[i + 1].energy) / 3;
    if (energies[i].energy > localAvg * threshold && energies[i].energy > energies[i - 1].energy && energies[i].energy > energies[i + 1].energy) {
      peaks.push(energies[i].index);
    }
  }
  
  return peaks;
}

function calculateBpmFromPeaks(peaks, sampleRate) {
  if (peaks.length < 2) return 120; // Default
  
  const intervals = [];
  for (let i = 1; i < peaks.length; i++) {
    const intervalSec = (peaks[i] - peaks[i - 1]) / sampleRate;
    const intervalBpm = 60 / intervalSec;
    // Only consider reasonable BPM range
    if (intervalBpm >= 60 && intervalBpm <= 200) {
      intervals.push(intervalBpm);
    }
  }
  
  if (intervals.length === 0) return 120;
  
  // Use histogram approach for most common BPM
  const buckets = {};
  intervals.forEach(bpm => {
    const rounded = Math.round(bpm);
    buckets[rounded] = (buckets[rounded] || 0) + 1;
  });
  
  let maxCount = 0;
  let dominantBpm = 120;
  Object.entries(buckets).forEach(([bpm, count]) => {
    if (count > maxCount) {
      maxCount = count;
      dominantBpm = parseInt(bpm);
    }
  });
  
  // Refine with average of intervals near dominant BPM
  const nearIntervals = intervals.filter(b => Math.abs(b - dominantBpm) < 3);
  if (nearIntervals.length > 0) {
    return nearIntervals.reduce((a, b) => a + b, 0) / nearIntervals.length;
  }
  
  return dominantBpm;
}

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