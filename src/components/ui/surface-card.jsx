import { cn } from "@/lib/utils";

/**
 * Sjednocený povrch pro karty v aplikaci.
 * Teplý papírový panel, tenká linka, žádný stín — redakční klid.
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
        "rounded-[14px] bg-card border border-border transition-colors duration-200",
        padded && "p-4",
        interactive && "hover:border-foreground/20 cursor-pointer",
        selected && "bg-primary/5 border-primary/40",
        className
      )}
      {...props}
    >
      {children}
    </Comp>
  );
}