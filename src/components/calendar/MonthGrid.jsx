import { getMonthGrid, sameDay, CZECH_WEEKDAYS, toISODate } from "@/lib/calendarUtils";
import CalendarPill from "./CalendarPill";
import { cn } from "@/lib/utils";

export default function MonthGrid({ year, month, items, onDragStart, onDrop, onPillClick }) {
  const cells = getMonthGrid(year, month);
  const today = new Date();
  const todayISO = toISODate(today);

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  return (
    <div className="border border-border/40 rounded-xl overflow-hidden bg-card/20">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 bg-muted/30 border-b border-border/40">
        {CZECH_WEEKDAYS.map(d => (
          <div key={d} className="px-2 py-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold text-center">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((cell, i) => {
          const iso = toISODate(cell.date);
          const dayItems = items.filter(it => sameDay(it.data.release_date, cell.date));
          const isToday = iso === todayISO;

          return (
            <div
              key={i}
              onDragOver={handleDragOver}
              onDrop={(e) => onDrop(e, iso)}
              className={cn(
                "min-h-[100px] p-1.5 border-r border-b border-border/30 flex flex-col gap-1 transition-colors",
                !cell.inMonth && "bg-background/40 opacity-40",
                isToday && "bg-primary/5",
                "hover:bg-muted/20"
              )}
            >
              <span className={cn(
                "text-[10px] font-medium tabular-nums",
                isToday ? "text-primary" : "text-muted-foreground"
              )}>
                {cell.date.getDate()}
              </span>

              <div className="space-y-1 flex-1">
                {dayItems.map(item => (
                  <CalendarPill
                    key={`${item.type}-${item.data.id}`}
                    item={item}
                    onDragStart={onDragStart}
                    onClick={onPillClick}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}