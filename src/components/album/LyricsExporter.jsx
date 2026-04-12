import { useState } from "react";
import { X, FileText, Download, Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { jsPDF } from "jspdf";

function buildLyricsText(track, versionKey = 'lyrics') {
  const lyrics = track[versionKey] || track.lyrics || '';
  if (!lyrics.trim()) return null;
  return lyrics;
}

function exportTxt(tracks, albumTitle) {
  const lines = [];
  lines.push(albumTitle.toUpperCase());
  lines.push('='.repeat(albumTitle.length));
  lines.push('');

  for (const track of tracks) {
    const lyrics = buildLyricsText(track);
    if (!lyrics) continue;
    lines.push(`${track.track_number ? track.track_number + '. ' : ''}${track.title}`);
    lines.push('-'.repeat(track.title.length + 3));
    lines.push('');
    lines.push(lyrics.trim());
    lines.push('');
    lines.push('');
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${albumTitle} - Texty.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportPdf(tracks, albumTitle) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 20;
  const maxW = pageW - margin * 2;
  let y = 25;

  function addPage() {
    doc.addPage();
    y = 20;
  }

  function checkY(needed = 10) {
    if (y + needed > 277) addPage();
  }

  // Title page
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(albumTitle, maxW);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 10 + 4;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(120, 120, 120);
  const tracksWithLyrics = tracks.filter(t => t.lyrics || t.lyrics_v2);
  doc.text(`${tracksWithLyrics.length} skladeb s textem`, margin, y);
  y += 14;
  doc.setTextColor(0, 0, 0);

  // Separator
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageW - margin, y);
  y += 10;

  for (const track of tracksWithLyrics) {
    const lyrics = buildLyricsText(track);
    if (!lyrics) continue;

    checkY(20);

    // Track title
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    const trackTitle = `${track.track_number ? track.track_number + '. ' : ''}${track.title}`;
    doc.text(trackTitle, margin, y);
    y += 6;

    // Meta
    const meta = [track.bpm ? `${Math.round(track.bpm)} BPM` : null, track.key || null].filter(Boolean).join(' · ');
    if (meta) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(140, 140, 140);
      doc.text(meta, margin, y);
      doc.setTextColor(0, 0, 0);
      y += 5;
    }

    y += 3;

    // Lyrics lines
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    const lyricsLines = lyrics.split('\n');
    for (const line of lyricsLines) {
      checkY(6);
      const tagMatch = line.trim().match(/^\[(.+)\]$/);
      if (tagMatch) {
        if (y > 30) y += 2;
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(60, 160, 100);
        doc.text(line.trim(), margin, y);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0, 0, 0);
        y += 5;
      } else if (!line.trim()) {
        y += 4;
      } else {
        const wrapped = doc.splitTextToSize(line, maxW);
        checkY(wrapped.length * 5);
        doc.text(wrapped, margin, y);
        y += wrapped.length * 5;
      }
    }

    y += 10;
    checkY(5);
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, y, pageW - margin, y);
    y += 10;
  }

  doc.save(`${albumTitle} - Texty.pdf`);
}

export default function LyricsExporter({ tracks, albumTitle, onClose }) {
  const [selected, setSelected] = useState(new Set(
    tracks.filter(t => t.lyrics || t.lyrics_v2).map(t => t.id)
  ));
  const [exporting, setExporting] = useState(null);
  const [done, setDone] = useState(null);

  function toggleTrack(id) {
    setSelected(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }

  function selectAll() {
    setSelected(new Set(tracks.filter(t => t.lyrics || t.lyrics_v2).map(t => t.id)));
  }

  const selectedTracks = tracks.filter(t => selected.has(t.id));
  const tracksWithLyrics = tracks.filter(t => t.lyrics || t.lyrics_v2);

  async function doExport(format) {
    setExporting(format);
    await new Promise(r => setTimeout(r, 100));
    if (format === 'txt') exportTxt(selectedTracks, albumTitle);
    else exportPdf(selectedTracks, albumTitle);
    setExporting(null);
    setDone(format);
    setTimeout(() => setDone(null), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border/50 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">Export textů</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Track selection */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-muted-foreground">Vyberte skladby k exportu</p>
            <button onClick={selectAll} className="text-xs text-primary hover:underline">Vše</button>
          </div>

          {tracksWithLyrics.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Žádné skladby nemají texty.</p>
          ) : (
            <div className="space-y-1 max-h-60 overflow-y-auto">
              {tracks.map(t => {
                const hasLyrics = !!(t.lyrics || t.lyrics_v2);
                const isSel = selected.has(t.id);
                return (
                  <button
                    key={t.id}
                    disabled={!hasLyrics}
                    onClick={() => toggleTrack(t.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left",
                      !hasLyrics && "opacity-30 cursor-not-allowed",
                      isSel ? "bg-primary/10 border border-primary/30" : "hover:bg-muted/50 border border-transparent"
                    )}
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors",
                      isSel ? "bg-primary border-primary" : "border-border"
                    )}>
                      {isSel && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                    </div>
                    <span className="text-sm flex-1 truncate">
                      {t.track_number ? `${t.track_number}. ` : ''}{t.title}
                    </span>
                    {!hasLyrics && <span className="text-[10px] text-muted-foreground">bez textu</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Export buttons */}
        <div className="px-4 pb-4 flex gap-2">
          <Button
            variant="outline"
            className="flex-1 gap-2"
            disabled={selected.size === 0 || !!exporting}
            onClick={() => doExport('txt')}
          >
            {exporting === 'txt' ? <Loader2 className="w-4 h-4 animate-spin" /> : done === 'txt' ? <Check className="w-4 h-4 text-primary" /> : <Download className="w-4 h-4" />}
            Export .txt
          </Button>
          <Button
            className="flex-1 gap-2"
            disabled={selected.size === 0 || !!exporting}
            onClick={() => doExport('pdf')}
          >
            {exporting === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : done === 'pdf' ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            Export .pdf
          </Button>
        </div>
      </div>
    </div>
  );
}