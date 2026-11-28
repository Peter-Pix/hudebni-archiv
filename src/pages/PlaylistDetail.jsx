import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, ListMusic, Trash2, GripVertical, Pencil, Check, X, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDuration, formatBpm } from "@/lib/formatters";
import TrackCard from "@/components/dashboard/TrackCard";
import { usePlayer } from "@/lib/player/usePlayer";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

export default function PlaylistDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState(null);
  const [playlistTracks, setPlaylistTracks] = useState([]); // PlaylistTrack records
  const [tracks, setTracks] = useState({}); // id -> Track
  const [loading, setLoading] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState("");
  const { playList } = usePlayer();

  function playPlaylist(startIndex = 0) {
    const target = orderedTracks[startIndex]?.track;
    const list = orderedTracks.map(x => x.track).filter(t => t.audio_file);
    if (list.length === 0 || !target) return;
    const idx = list.findIndex(t => t.id === target.id);
    playList(list, idx < 0 ? 0 : idx);
  }

  async function load() {
    const [pls, pts] = await Promise.all([
      base44.entities.Playlist.filter({ id }),
      base44.entities.PlaylistTrack.filter({ playlist_id: id }, 'order'),
    ]);
    if (pls.length === 0) { navigate('/playlists'); return; }
    setPlaylist(pls[0]);
    setNameVal(pls[0].name);
    setPlaylistTracks(pts);

    if (pts.length > 0) {
      const allTracks = await base44.entities.Track.list();
      const map = {};
      allTracks.forEach(t => { map[t.id] = t; });
      setTracks(map);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, [id]);

  const orderedTracks = useMemo(() =>
    playlistTracks
      .map(pt => ({ pt, track: tracks[pt.track_id] }))
      .filter(x => x.track),
    [playlistTracks, tracks]
  );

  const totalDuration = useMemo(() =>
    orderedTracks.reduce((s, { track }) => s + (track.duration_seconds || 0), 0),
    [orderedTracks]
  );

  async function handleDragEnd(result) {
    if (!result.destination) return;
    const reordered = Array.from(playlistTracks);
    const [moved] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, moved);
    setPlaylistTracks(reordered);
    for (let i = 0; i < reordered.length; i++) {
      await base44.entities.PlaylistTrack.update(reordered[i].id, { order: i + 1 });
    }
  }

  async function removeTrack(ptId) {
    await base44.entities.PlaylistTrack.delete(ptId);
    setPlaylistTracks(prev => prev.filter(pt => pt.id !== ptId));
  }

  async function saveName() {
    if (!nameVal.trim()) return;
    await base44.entities.Playlist.update(playlist.id, { name: nameVal.trim() });
    setPlaylist(prev => ({ ...prev, name: nameVal.trim() }));
    setEditingName(false);
  }

  if (loading) return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <button onClick={() => navigate(-1)} className="hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <Link to="/playlists" className="hover:text-foreground transition-colors">Playlisty</Link>
        <span>/</span>
        <span className="text-foreground">{playlist.name}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-6 mb-8">
        <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl overflow-hidden bg-muted flex-shrink-0 mx-auto sm:mx-0 flex items-center justify-center">
          {playlist.cover_image
            ? <img src={playlist.cover_image} alt="" className="w-full h-full object-cover" />
            : <ListMusic className="w-12 h-12 text-muted-foreground/40" />
          }
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Playlist</p>
          {editingName ? (
            <div className="flex items-center gap-2 mb-2">
              <Input
                autoFocus
                value={nameVal}
                onChange={e => setNameVal(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditingName(false); }}
                className="text-2xl font-bold h-auto py-1 bg-card/30 border-border/50"
              />
              <button onClick={saveName} className="text-primary hover:text-primary/80"><Check className="w-5 h-5" /></button>
              <button onClick={() => setEditingName(false)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-3xl font-bold tracking-tight">{playlist.name}</h1>
              <button onClick={() => setEditingName(true)} className="text-muted-foreground hover:text-foreground transition-colors">
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            {orderedTracks.length} {orderedTracks.length === 1 ? 'skladba' : orderedTracks.length < 5 ? 'skladby' : 'skladeb'} · {formatDuration(totalDuration)}
          </p>
          <Button size="sm" onClick={() => playPlaylist(0)} disabled={orderedTracks.every(({ track }) => !track.audio_file)} className="mt-4 gap-1.5 h-8 text-xs">
            <PlayCircle className="w-3.5 h-3.5" />
            Přehrát playlist
          </Button>
        </div>
      </div>

      {/* Track list */}
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">Skladby</h3>
        {orderedTracks.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <ListMusic className="w-10 h-10 mx-auto mb-2 opacity-20" />
            <p className="text-sm">Playlist je prázdný</p>
            <p className="text-xs mt-1 opacity-70">Přidejte skladby z jejich detailu</p>
          </div>
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="playlist-tracks">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-1">
                  {orderedTracks.map(({ pt, track }, i) => (
                    <Draggable key={pt.id} draggableId={pt.id} index={i}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className={`flex items-center gap-1 ${snapshot.isDragging ? 'opacity-80' : ''}`}
                        >
                          <TrackCard
                            track={track}
                            index={i}
                            dragHandle={provided.dragHandleProps}
                            onPlay={() => playPlaylist(i)}
                          />
                          <button
                            onClick={() => removeTrack(pt.id)}
                            className="flex-shrink-0 p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}
      </div>
    </div>
  );
}