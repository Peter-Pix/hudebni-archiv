import { useEffect, useState } from "react";

const PHRASES = [
  "přemýšlím",
  "skládám slova",
  "hledám rým",
  "ladím flow",
  "dolaďuju",
  "zkoumám text",
  "počítám slabiky",
  "připravuju nápad",
];

export default function ThinkingIndicator({ className = "" }) {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * PHRASES.length));

  useEffect(() => {
    const t = setInterval(() => {
      setIdx(i => (i + 1) % PHRASES.length);
    }, 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs text-muted-foreground italic ${className}`}>
      <span>{PHRASES[idx]}</span>
      <span className="inline-flex gap-0.5">
        <Dot delay="0ms" />
        <Dot delay="200ms" />
        <Dot delay="400ms" />
      </span>
    </span>
  );
}

function Dot({ delay }) {
  return (
    <span
      className="w-1 h-1 rounded-full bg-current animate-pulse"
      style={{ animationDelay: delay, animationDuration: "1s" }}
    />
  );
}