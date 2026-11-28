import { Plus, Trash2, GripVertical } from "lucide-react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { cn } from "@/lib/utils";
import { SECTION_TYPES, getSectionColor } from "@/utils/sectionParser";
import { useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@/components/ui/alert-dialog";

export default function SectionList({ sections, activeIndex, onSelect, onAdd, onDelete, onReorder }) {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sekce</h3>
        <button
          onClick={() => setShowAdd(v => !v)}
          className="w-6 h-6 rounded-md bg-primary/15 hover:bg-primary/25 text-primary flex items-center justify-center transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {showAdd && (
        <div className="bg-card/60 border border-border/40 rounded-lg p-2 grid grid-cols-2 gap-1 mb-2">
          {SECTION_TYPES.map(type => (
            <button
              key={type}
              onClick={() => { onAdd(type); setShowAdd(false); }}
              className={cn(
                "text-[11px] px-2 py-1 rounded border transition-colors text-left",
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
                        "group flex items-center gap-1.5 rounded-lg border transition-all",
                        i === activeIndex
                          ? "bg-primary/10 border-primary/40"
                          : "bg-card/40 border-border/30 hover:bg-card/70",
                        snapshot.isDragging && "opacity-80 shadow-xl"
                      )}
                    >
                      <div {...prov.dragHandleProps} className="px-1 py-2 text-muted-foreground/40 hover:text-muted-foreground cursor-grab">
                        <GripVertical className="w-3.5 h-3.5" />
                      </div>
                      <button
                        onClick={() => onSelect(i)}
                        className="flex-1 text-left py-2 min-w-0"
                      >
                        <div className="flex items-center gap-2">
                          <span className={cn("text-[10px] px-1.5 py-0.5 rounded border", getSectionColor(section.type))}>
                            {section.type}
                          </span>
                          <span className="text-xs font-medium truncate">
                            {section.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                          {section.text.split("\n")[0]?.slice(0, 30) || "Prázdné"}
                        </p>
                      </button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button className="p-1.5 text-muted-foreground/40 hover:text-destructive opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all">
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