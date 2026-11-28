import { Music, Play, Pause, GripVertical, Trash2, X, ListMusic, History } from "lucide-react";
import { usePlayer } from "@/lib/player/usePlayer";
import { formatDuration } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";

export default function QueuePanel() {
  const {
    queue, index, history, isPlaying, queuePanelOpen,
    toggleQueuePanel, jumpTo, removeFromQueue, reorderQueue, clearQueue, togglePlay,
  } = usePlayer();

  if (!queuePanelOpen) return null;

  const upcoming = queue.slice(index + 1);

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={toggleQueuePanel}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] animate-in fade-in"
      />
      {/* Panel */}
      <aside className="fixed right-0 top-0 bottom-0 w-full sm:w-96 bg-card border-l border-border/50 z-[61] flex flex-col shadow-2xl animate-in slide-in-from-right">
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-border/30 flex-shrink-0">
          <div className="flex items-center gap-2">
            <ListMusic className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-sm">Fronta</h2>
            <span className="text-[11px] text-muted-foreground">({queue.length})</span>
          </div>
          <div className="flex items-center gap-1">
            {queue.length > 0 && (
              <button
                onClick={clearQueue}
                className="text-[11px] text-muted-foreground hover:text-destructive px-2 py-1 rounded transition-colors"
              >
                Vyčistit
              </button>
            )}
            <button onClick={toggleQueuePanel} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {queue.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8 text-center">
              <ListMusic className="w-10 h-10 mb-3 opacity-30" />
              <p className="text-sm">Fronta je prázdná</p>
              <p className="text-xs mt-1 opacity-70">Klikněte na libovolnou skladbu pro přehrání</p>
            </div>
          ) : (
            <DragDropContext onDragEnd={(r) => {
              if (!r.destination) return;
              // Draggable indices are local (0-based) within the "upcoming" list;
              // offset them back to full-queue indices for the store.
              const offset = index + 1;
              reorderQueue(offset + r.source.index, offset + r.destination.index);
            }}>
              {/* Now playing */}
              {queue[index] && (
                <div className="px-4 pt-3 pb-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
                    Hraje
                  </p>
                  <QueueItem
                    track={queue[index]}
                    idx={index}
                    isCurrent
                    isPlaying={isPlaying}
                    onClick={togglePlay}
                  />
                </div>
              )}

              {/* Upcoming */}
              {upcoming.length > 0 && (
                <div className="px-4 pt-3 pb-2">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
                    Další ({upcoming.length})
                  </p>
                  <Droppable droppableId="queue">
                    {(provided) => (
                      <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-1">
                        {upcoming.map((t, i) => (
                          <Draggable key={`${t.id}-${index + 1 + i}`} draggableId={`${t.id}-${index + 1 + i}`} index={i}>
                            {(p, snap) => (
                              <div
                                ref={p.innerRef}
                                {...p.draggableProps}
                                className={snap.isDragging ? 'opacity-90' : ''}
                              >
                                <QueueItem
                                  track={t}
                                  idx={index + 1 + i}
                                  dragHandle={p.dragHandleProps}
                                  onClick={() => jumpTo(index + 1 + i)}
                                  onRemove={() => removeFromQueue(index + 1 + i)}
                                />
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              )}
            </DragDropContext>
          )}

          {/* History */}
          {history.length > 0 && (
            <div className="px-4 pt-3 pb-6 border-t border-border/30 mt-3">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2 flex items-center gap-1.5">
                <History className="w-3 h-3" /> Historie
              </p>
              <div className="space-y-1 opacity-70">
                {history.slice(0, 10).map((t, i) => (
                  <QueueItem key={`h-${t.id}-${i}`} track={t} history />
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function QueueItem({ track, idx, isCurrent, isPlaying, onClick, onRemove, dragHandle, history }) {
  return (
    <div className={cn(
      "group flex items-center gap-2.5 px-2 py-2 rounded-lg transition-colors",
      isCurrent ? "bg-primary/10" : "hover:bg-muted/40"
    )}>
      {dragHandle && (
        <div {...dragHandle} className="cursor-grab text-muted-foreground/40 hover:text-muted-foreground transition-colors flex-shrink-0">
          <GripVertical className="w-3.5 h-3.5" />
        </div>
      )}
      <button
        onClick={onClick}
        disabled={!onClick}
        className="relative w-9 h-9 rounded-md bg-muted overflow-hidden flex-shrink-0 group/cover"
      >
        {track.cover_image
          ? <img src={track.cover_image} alt="" className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center"><Music className="w-3.5 h-3.5 text-muted-foreground" /></div>
        }
        {onClick && (
          <div className={cn(
            "absolute inset-0 bg-black/60 flex items-center justify-center transition-opacity",
            isCurrent ? "opacity-100" : "opacity-0 group-hover/cover:opacity-100"
          )}>
            {isCurrent && isPlaying
              ? <Pause className="w-3.5 h-3.5 text-white fill-white" />
              : <Play className="w-3.5 h-3.5 text-white fill-white" />
            }
          </div>
        )}
      </button>
      <button
        onClick={onClick}
        disabled={!onClick}
        className="flex-1 min-w-0 text-left"
      >
        <p className={cn(
          "text-xs font-medium truncate",
          isCurrent && "text-primary"
        )}>
          {track.title}
        </p>
        {track.duration_seconds && (
          <p className="text-[10px] text-muted-foreground tabular-nums">
            {formatDuration(track.duration_seconds)}
          </p>
        )}
      </button>
      {onRemove && (
        <button
          onClick={onRemove}
          className="w-7 h-7 flex items-center justify-center rounded text-muted-foreground hover:text-destructive opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}