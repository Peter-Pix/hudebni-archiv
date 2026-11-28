import CopyButton from "./CopyButton";

export default function PromoHooks({ hooks }) {
  if (!Array.isArray(hooks) || hooks.length === 0) return null;
  return (
    <div className="bg-muted/20 border border-border/30 rounded-xl p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Hooky na obrazovku</p>
        <CopyButton text={hooks.join("\n")} />
      </div>
      <ul className="space-y-1.5">
        {hooks.map((hook, i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            <span className="text-primary/50 text-xs mt-0.5 w-3 shrink-0">{i + 1}</span>
            <span className="flex-1 leading-snug">{hook}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}