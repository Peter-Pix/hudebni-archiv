import { useRef, useState, useCallback } from "react";

// Simple bounded undo stack. Stores snapshots of any value + a label.
export function useHistory(max = 30) {
  const stackRef = useRef([]);
  const [last, setLast] = useState(null);
  const [count, setCount] = useState(0);

  const push = useCallback((value, label = "") => {
    stackRef.current.push({ value, label, ts: Date.now() });
    if (stackRef.current.length > max) stackRef.current.shift();
    setLast({ label, ts: Date.now() });
    setCount(stackRef.current.length);
  }, [max]);

  const pop = useCallback(() => {
    const item = stackRef.current.pop();
    setLast(stackRef.current.length > 0 ? stackRef.current[stackRef.current.length - 1] : null);
    setCount(stackRef.current.length);
    return item || null;
  }, []);

  const clear = useCallback(() => {
    stackRef.current = [];
    setLast(null);
    setCount(0);
  }, []);

  return { push, pop, clear, last, count };
}