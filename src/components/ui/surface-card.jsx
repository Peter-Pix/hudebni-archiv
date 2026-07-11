import { cn } from "@/lib/utils";

/**
 * Sjednocený "Apple-style" povrch pro všechny karty v aplikaci.
 * Klidné, měkké pozadí, jemný border, hladký hover — konzistentní s katalogem.
 *
 * Props:
 * - interactive: přidá hover stav (pro klikací karty)
 * - as: element/komponenta k renderování (default "div", lze i Link)
 * - padded: přidá výchozí padding (default true)
 */
export default function SurfaceCard({
  as: Comp = "div",
  interactive = false,
  padded = true,
  selected = false,
  className,
  children,
  ...props
}) {
  return (
    <Comp
      className={cn(
        "rounded-2xl bg-card/30 border border-border/40 transition-colors duration-200",
        padded && "p-4",
        interactive && "hover:bg-card/50 hover:border-border/60 cursor-pointer",
        selected && "bg-primary/10 border-primary/40",
        className
      )}
      {...props}
    >
      {children}
    </Comp>
  );
}