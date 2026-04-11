import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Music, Disc3, ChevronDown, ChevronUp, Calendar } from "lucide-react";
import { formatDuration, getGenreColor } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const ERAS = [
  { label: "Vše", range: null },
  { label: "2020s", range: [2020, 2029] },
  { label: "2010s", range: [2010, 2019] },
  { label: "2000s", range: [2000, 2009] },
  { label: "90s", range: [1990, 1999] },
  { label: "Starší", range: [0, 1989] },
];

function getYear(item) {
  // albums have release_date, tracks use created_date
  const d = item.release_date || item.created_date;
  if (!d) return null;
  return new Date(d).getFullYear();
}

export default function Timeline() {
  const [tracks, setTracks] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [era, setEra] = useState(null);
  const [collapsedYears, setCollapsedYears] = useState({});

  useEffect(() => {
    Promise.all([
      base44.entities.Track.list('-created_date'),
      base44.entities.Album.list('-created_date'),
    ]).then(([t, a]) => {
      setTracks(t);
      setAlbums(a);
      setLoading(false);
    });
  }, []);

  const grouped = useMemo(() => {
    const all = [
      ...albums.map(a => ({ ...a, _type: 'album' })),
      ...tracks.map(t => ({ ...t, _type: 'track' })),
    ];

    const filtered = era
      ? all.filter(item => {
          const y = getYear(item);
          return y !== null && y >= era[0] && y <= era[1];
        })
      : all;

    const byYear = {};
    filtered.forEach(item => {
      const y = getYear(item) || 'Neznámý';
      if (!byYear[y]) byYear[y] = [];
      byYear[y].push(item);
    });

    return Object.entries(byYear).sort((a, b) => {
      if (a[0] === 'Neznámý') return 1;
      if (b[0] === 'Neznámý') return -1;
      return Number(b[0]) - Number(a[0]);
    });
  }, [tracks, albums, era]);

  function toggleYear(year) {
    setCollapsedYears(prev => ({ ...prev, [year]: !prev[year] }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <Calendar className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Časová osa</h1>
        </div>
        <p className="text-sm text-muted-foreground">Procházejte hudební archiv chronologicky</p>
      </div>

      {/* Era filter */}
      <div className="flex flex-wrap gap-2 mb-8">
        {ERAS.map(e => (
          <button
            key={e.label}
            onClick={() => setEra(e.range)}
            className={cn(
              "text-xs px-3 py-1.5 rounded-full border transition-all duration-200",
              JSON.stringify(era) === JSON.stringify(e.range)
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border/50 text-muted-foreground hover:border-border hover:text-foreground"
            )}
          >
            {e.label}
          </button>
        ))}
      </div>

      {grouped.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <Calendar className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="text-sm">Žádný obsah pro toto období</p>
        </div>
      )}

      {/* Timeline */}
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-[88px] top-0 bottom-0 w-px bg-border/40" />

        <div className="space-y-8">
          {grouped.map(([year, items]) => (
            <div key={year} className="relative">
              {/* Year label */}
              <div className="flex items-start gap-6">
                <div className="w-[80px] text-right flex-shrink-0 pt-1">
                  <span className="text-sm font-bold text-primary tabular-nums">{year}</span>
                </div>

                {/* Dot on timeline */}
                <div className="relative flex-shrink-0 mt-2">
                  <div className="w-3 h-3 rounded-full bg-primary ring-4 ring-background" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 pb-2">
                  <button
                    onClick={() => toggleYear(year)}
                    className="flex items-center gap-2 mb-3 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <span>{items.length} položek</span>
                    {collapsedYears[year]
                      ? <ChevronDown className="w-3.5 h-3.5" />
                      : <ChevronUp className="w-3.5 h-3.5" />
                    }
                  </button>

                  {!collapsedYears[year] && (
                    <div className="space-y-2">
                      {items.map(item => (
                        item._type === 'album'
                          ? <AlbumEntry key={`album-${item.id}`} album={item} />
                          : <TrackEntry key={`track-${item.id}`} track={item} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AlbumEntry({ album }) {
  return (
    <Link
      to={`/album/${album.id}`}
      className="flex items-center gap-3 p-3 rounded-xl bg-card/40 border border-border/40 hover:border-primary/30 hover:bg-card/70 transition-all duration-200 group"
    >
      <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
        {album.cover_image
          ? <img src={album.cover_image} alt="" className="w-full h-full object-cover" />
          : <Disc3 className="w-5 h-5 text-muted-foreground" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{album.title}</p>
        <p className="text-[11px] text-muted-foreground">Album</p>
      </div>
      {album.release_date && (
        <span className="text-[10px] text-muted-foreground tabular-nums flex-shrink-0">
          {new Date(album.release_date).toLocaleDateString('cs-CZ')}
        </span>
      )}
    </Link>
  );
}

function TrackEntry({ track }) {
  return (
    <Link
      to={`/track/${track.id}`}
      className="flex items-center gap-3 p-3 rounded-xl bg-card/20 border border-border/30 hover:border-border/60 hover:bg-card/50 transition-all duration-200 group"
    >
      <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
        {track.cover_image
          ? <img src={track.cover_image} alt="" className="w-full h-full object-cover" />
          : <Music className="w-5 h-5 text-muted-foreground" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{track.title}</p>
        <div className="flex items-center gap-2 mt-0.5">
          {(track.genre || []).slice(0, 2).map(g => (
            <span key={g} className={cn("text-[9px] px-1.5 py-0.5 rounded-full", getGenreColor(g))}>{g}</span>
          ))}
        </div>
      </div>
      <span className="text-[10px] text-muted-foreground tabular-nums flex-shrink-0">
        {track.duration_seconds ? formatDuration(track.duration_seconds) : ''}
      </span>
    </Link>
  );
}