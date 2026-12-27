import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * Pins an open list to its trigger in window coordinates, so a scrolling table or form cannot cut it off.
 * Flips above when there is no room below, and closes when the page moves underneath it.
 */
export function useAnchored(open: boolean, trigger: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, setOpen: (open: boolean) => void) {
  const [pos, setPos] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => {
    if (!open || !trigger.current || !panel.current) return;
    const box = trigger.current.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = panel.current;
    const lowest = window.innerHeight - h - 8;
    const above = box.top - h - 6;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the size is only known once the panel is on the page
    setPos({
      left: Math.max(8, Math.min(box.left, window.innerWidth - w - 8)),
      top: box.bottom + 6 <= lowest ? box.bottom + 6 : above >= 8 ? above : Math.max(8, lowest),
    });
    const close = (e: Event) => {
      if (!(e.target instanceof Node && panel.current?.contains(e.target))) setOpen(false);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, trigger, panel, setOpen]);
  return pos;
}
