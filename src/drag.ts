import type { PointerEvent as ReactPointerEvent } from "react";

export function dragToReorder(e: ReactPointerEvent<HTMLElement>, attr: string, onDrop: (overId: string, after: boolean) => void) {
  if (e.button !== 0) return;
  const source = e.currentTarget;
  const scroller = source.closest<HTMLElement>(".items, .nav");
  const x0 = e.clientX;
  const y0 = e.clientY;
  let over: HTMLElement | null = null;
  let after = false;
  let active = false;

  const mark = (el: HTMLElement | null, below: boolean) => {
    over?.classList.remove("drop-before", "drop-after");
    over = el;
    after = below;
    el?.classList.add(below ? "drop-after" : "drop-before");
  };

  const move = (ev: PointerEvent) => {
    if (!active) {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      active = true;
      source.classList.add("dragging");
      document.body.classList.add("reordering");
    }
    if (scroller) {
      const box = scroller.getBoundingClientRect();
      if (ev.clientY < box.top + 32) scroller.scrollBy(0, -14);
      if (ev.clientY > box.bottom - 32) scroller.scrollBy(0, 14);
    }
    const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>(`[${attr}]`) ?? null;
    if (!el || el === source) return mark(null, false);
    const r = el.getBoundingClientRect();
    mark(el, ev.clientY > r.top + r.height / 2);
  };

  const swallow = (ev: MouseEvent) => {
    ev.stopPropagation();
    ev.preventDefault();
  };

  const finish = (drop: boolean) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", key, true);
    if (!active) return;
    source.classList.remove("dragging");
    document.body.classList.remove("reordering");
    const target = over;
    const below = after;
    mark(null, false);
    window.addEventListener("click", swallow, true);
    window.setTimeout(() => window.removeEventListener("click", swallow, true));
    if (drop && target) onDrop(target.getAttribute(attr)!, below);
  };

  const up = () => finish(true);
  const cancel = () => finish(false);
  const key = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.stopPropagation();
    finish(false);
  };

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("keydown", key, true);
}
