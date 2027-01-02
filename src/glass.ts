import { useEffect } from "react";

// One pointer listener for the entire dashboard. Only paint the glass under
// the pointer, independently of React and the rate of touch events.
export function useGlass(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const sky = document.querySelector<HTMLElement>(".ambient");
    if (!sky) return;
    let tile: HTMLElement | null = null,
      raf = 0,
      px = 0,
      py = 0;
    function clear() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      tile?.removeAttribute("data-light");
      tile = null;
    }
    function paint() {
      raf = 0;
      if (!tile) return;
      const box = tile.getBoundingClientRect();
      tile.style.setProperty("--spot-x", px - box.left + "px");
      tile.style.setProperty("--spot-y", py - box.top + "px");
      tile.dataset.light = "";
      sky!.style.setProperty("--shift-x", (px / innerWidth - 0.5) * 36 + "px");
      sky!.style.setProperty("--shift-y", (py / innerHeight - 0.5) * 28 + "px");
    }
    function move(e: PointerEvent) {
      if (!e.isPrimary) return;
      const next =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>(
              ".glass, .mini, .dateStrip, .dialogBody",
            )
          : null;
      if (next !== tile) {
        clear();
        tile = next;
      }
      if (!tile) return;
      px = e.clientX;
      py = e.clientY;
      if (e.type === "pointerdown") {
        cancelAnimationFrame(raf);
        paint();
        tile.style.setProperty(
          "--origin-x",
          tile.style.getPropertyValue("--spot-x"),
        );
        tile.style.setProperty(
          "--origin-y",
          tile.style.getPropertyValue("--spot-y"),
        );
        tile.dataset.ripple = tile.dataset.ripple === "a" ? "b" : "a";
      } else if (!raf) raf = requestAnimationFrame(paint);
    }
    function up(e: PointerEvent) {
      if (e.pointerType !== "mouse") clear();
    }
    const controller = new AbortController(),
      opts = { passive: true, signal: controller.signal };
    document.addEventListener("pointermove", move, opts);
    document.addEventListener("pointerdown", move, opts);
    document.addEventListener("pointerup", up, opts);
    document.addEventListener("pointercancel", clear, opts);
    window.addEventListener("blur", clear, opts);
    document.addEventListener("scroll", clear, { ...opts, capture: true });
    return () => {
      controller.abort();
      clear();
      sky.style.removeProperty("--shift-x");
      sky.style.removeProperty("--shift-y");
    };
  }, [enabled]);
}
