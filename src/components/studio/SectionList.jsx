import { Plus, Trash2, GripVertical } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { cn } from "@/lib/utils";
import { SECTION_TYPES, getSectionColor } from "@/utils/sectionParser";
import { useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export default function SectionList({ sections, activeIndex, onSelect, onAdd, onDelete, onReorder, headerAction }) {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">Sekce</h3>
        <div className="flex items-center gap-1">
          {headerAction}
          <button
            onClick={() => setShowAdd(v => !v)}
            aria-label="Přidat sekci"
            className="w-7 h-7 rounded-[10px] text-muted-foreground hover:text-foreground hover:bg-foreground/5 flex items-center justify-center transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showAdd && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {SECTION_TYPES.map(type => (
            <button
              key={type}
              onClick={() => { onAdd(type); setShowAdd(false); }}
              className={cn(
                "text-[11px] px-2.5 py-1 rounded-full border transition-colors",
                getSectionColor(type),
                "hover:opacity-80"
              )}
            >
              + {type}
            </button>
          ))}
        </div>
      )}

      <DragDropContext onDragEnd={(r) => r.destination && onReorder(r.source.index, r.destination.index)}>
        <Droppable droppableId="sections">
          {(provided) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-1">
              {sections.map((section, i) => (
                <Draggable key={i} draggableId={`s-${i}`} index={i}>
                  {(prov, snapshot) => (
                    <div
                      ref={prov.innerRef}
                      {...prov.draggableProps}
                      className={cn(
                        "group relative flex items-center gap-1 border-b border-border/40 transition-colors",
                        i === activeIndex ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                        snapshot.isDragging && "bg-card"
                      )}
                    >
                      {i === activeIndex && <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-primary" />}
                      <div {...prov.dragHandleProps} className="pl-1.5 pr-0.5 py-2.5 text-muted-foreground/30 hover:text-muted-foreground cursor-grab">
                        <GripVertical className="w-3.5 h-3.5" />
                      </div>
                      <button
                        onClick={() => onSelect(i)}
                        className="flex-1 text-left py-2.5 pl-1 min-w-0"
                      >
                        <span className={cn("block text-[13px] font-medium truncate", i === activeIndex ? "text-foreground" : "text-foreground/80")}>
                          {section.label}
                        </span>
                        <p className="text-[11px] text-muted-foreground/70 mt-0.5 truncate">
                          {section.text.split("\n")[0]?.slice(0, 34) || "Prázdné"}
                        </p>
                      </button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button className="p-1.5 mr-1 text-muted-foreground/30 hover:text-destructive transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Smazat sekci?</AlertDialogTitle>
                            <AlertDialogDescription>Sekce „{section.label}" bude odstraněna.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Zrušit</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDelete(i)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                              Smazat
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}