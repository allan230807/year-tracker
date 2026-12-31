import { useRef, type TouchEvent } from "react";
export function useSwipe(on: (step: number) => void) {
  const start = useRef<number[] | null>(null);
  const reset = () => {
    start.current = null;
  };
  return {
    onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      start.current =
        e.touches.length === 1 &&
        t.clientX > 20 &&
        t.clientX < window.innerWidth - 20
          ? [t.clientX, t.clientY]
          : null;
    },
    onTouchCancel: reset,
    onTouchEnd(e: TouchEvent) {
      if (!start.current) return;
      const t = e.changedTouches[0],
        dx = t.clientX - start.current[0],
        dy = t.clientY - start.current[1];
      reset();
      if (Math.abs(dx) >= 46 && Math.abs(dx) > Math.abs(dy) * 1.8)
        on(dx < 0 ? 1 : -1);
    },
  };
}
