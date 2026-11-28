import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { SONG_TEMPLATES } from "@/lib/songTemplates";

export default function TemplatePicker({ onApply }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex items-center text-[11px] text-muted-foreground hover:text-foreground transition-colors">
          Šablony
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel className="text-xs">Struktura písně</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {SONG_TEMPLATES.map(t => (
          <DropdownMenuItem
            key={t.id}
            onSelect={() => onApply(t)}
            className="flex flex-col items-start gap-0.5 py-2"
          >
            <span className="text-sm font-medium">{t.name}</span>
            <span className="text-[11px] text-muted-foreground">{t.description}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}