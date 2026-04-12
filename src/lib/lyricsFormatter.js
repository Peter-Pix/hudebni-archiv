/**
 * Lyrics formatting utilities
 */

const TAG_MAP = {
  intro: 'Intro',
  outro: 'Outro',
  chorus: 'Chorus',
  bridge: 'Bridge',
  hook: 'Hook',
  breakdown: 'Breakdown',
  instrumental: 'Instrumental',
  interlude: 'Interlude',
  'pre-chorus': 'Pre-Chorus',
  prechorus: 'Pre-Chorus',
  'post-chorus': 'Post-Chorus',
  postcorus: 'Post-Chorus',
  refren: 'Chorus',
  refrén: 'Chorus',
  sloka: 'Verse',
  verse: 'Verse',
};

export function formatLyrics(raw) {
  if (!raw) return '';

  // Normalize line endings
  let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Remove double+ spaces within lines
  text = text.split('\n').map(line => line.replace(/  +/g, ' ').trimEnd()).join('\n');

  // Track verse count
  const verseCounts = {};

  // Fix tags
  text = text.replace(/\[([^\]]+)\]/g, (match, inner) => {
    const trimmed = inner.trim().toLowerCase();

    // Check for numbered verse: "verse 2", "sloka 2", "verse2"
    const numberedMatch = trimmed.match(/^(verse|sloka|v|part|část)\s*(\d+)$/i);
    if (numberedMatch) {
      return `[Verse ${numberedMatch[2]}]`;
    }

    // Check if base tag is verse-like (needs numbering)
    if (['verse', 'sloka'].includes(trimmed)) {
      verseCounts['verse'] = (verseCounts['verse'] || 0) + 1;
      return `[Verse ${verseCounts['verse']}]`;
    }

    // Standard tag
    const mapped = TAG_MAP[trimmed];
    if (mapped) return `[${mapped}]`;

    // Capitalize first letter of each word
    return `[${inner.trim().replace(/\b\w/g, c => c.toUpperCase())}]`;
  });

  // Normalize blank lines: ensure exactly one blank line before each [Tag], no trailing blank lines in sections
  const lines = text.split('\n');
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isTag = /^\[.+\]$/.test(line.trim());
    const prevIsBlank = result.length > 0 && result[result.length - 1] === '';

    if (isTag && result.length > 0 && !prevIsBlank) {
      result.push('');
    }
    result.push(line);
  }

  // Remove leading/trailing blank lines
  while (result.length > 0 && result[0] === '') result.shift();
  while (result.length > 0 && result[result.length - 1] === '') result.pop();

  // Ensure single blank line between sections (not double blanks)
  const deduped = [];
  for (const line of result) {
    if (line === '' && deduped.length > 0 && deduped[deduped.length - 1] === '') continue;
    deduped.push(line);
  }

  return deduped.join('\n');
}

export function parseLyricsSections(lyrics) {
  if (!lyrics) return [{ tag: null, lines: [] }];
  const lines = lyrics.split('\n');
  const sections = [];
  let current = null;

  for (const line of lines) {
    const tagMatch = line.trim().match(/^\[(.+)\]$/);
    if (tagMatch) {
      current = { tag: tagMatch[1], lines: [] };
      sections.push(current);
    } else {
      if (!current) {
        current = { tag: null, lines: [] };
        sections.push(current);
      }
      current.lines.push(line);
    }
  }

  // Remove trailing blank lines from each section
  return sections.map(s => ({
    ...s,
    lines: s.lines.join('\n').trimEnd().split('\n'),
  }));
}

export function countWordsAndBars(lyrics) {
  if (!lyrics) return { words: 0, bars: 0 };
  const clean = lyrics.replace(/\[.+?\]/g, '').trim();
  const lines = clean.split('\n').filter(l => l.trim().length > 0);
  const words = clean.split(/\s+/).filter(Boolean).length;
  const bars = Math.round(lines.length / 2);
  return { words, bars };
}

/**
 * Simple diff: returns array of {text, type: 'same'|'added'|'removed'}
 */
export function diffLyrics(base, alt) {
  const baseLines = (base || '').split('\n');
  const altLines = (alt || '').split('\n');

  // LCS-based diff
  const result = [];
  let bi = 0, ai = 0;

  // Build LCS table
  const m = baseLines.length, n = altLines.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (baseLines[i] === altLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  bi = 0; ai = 0;
  while (bi < m || ai < n) {
    if (bi < m && ai < n && baseLines[bi] === altLines[ai]) {
      result.push({ text: baseLines[bi], type: 'same' });
      bi++; ai++;
    } else if (ai < n && (bi >= m || dp[bi][ai + 1] >= dp[bi + 1][ai])) {
      result.push({ text: altLines[ai], type: 'added' });
      ai++;
    } else {
      result.push({ text: baseLines[bi], type: 'removed' });
      bi++;
    }
  }

  return result;
}