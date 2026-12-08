import type { PointerEvent as ReactPointerEvent } from "react";

export type Place = "before" | "after" | "into";

const all = (attr: string) => [...document.querySelectorAll<HTMLElement>(`[${attr}]`)];

function settle(attr: string, first: Map<string, DOMRect>) {
  requestAnimationFrame(() => {
    for (const el of all(attr)) {
      const from = first.get(el.getAttribute(attr)!);
      if (!from) continue;
      const to = el.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (dx || dy) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.2, .8, .2, 1)" });
      }
    }
  });
}

export function dragToReorder(
  e: ReactPointerEvent<HTMLElement>,
  attr: string,
  into: boolean,
  onDrop: (overId: string, place: Place) => void,
) {
  if (e.button !== 0) return;
  const source = e.currentTarget;
  const scroller = source.closest<HTMLElement>(".items, .nav");
  const x0 = e.clientX;
  const y0 = e.clientY;
  let over: HTMLElement | null = null;
  let place: Place = "before";
  let ghost: HTMLElement | null = null;
  let line: HTMLElement | null = null;

  const mark = (el: HTMLElement | null, next: Place) => {
    over?.classList.remove("drop-into");
    over = el;
    place = next;
    if (!line) return;
    if (!el || next === "into") {
      el?.classList.add("drop-into");
      line.style.opacity = "0";
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    line.style.opacity = "1";
    line.style.left = `${r.left + pad}px`;
    line.style.width = `${r.width - pad}px`;
    line.style.top = `${(next === "before" ? r.top : r.bottom) - 1}px`;
  };

  const start = () => {
    const r = source.getBoundingClientRect();
    ghost = source.cloneNode(true) as HTMLElement;
    ghost.removeAttribute("id");
    ghost.removeAttribute(attr);
    ghost.removeAttribute("data-view");
    ghost.classList.add("drag-ghost");
    ghost.style.left = `${r.left}px`;
    ghost.style.top = `${r.top}px`;
    ghost.style.width = `${r.width}px`;
    ghost.style.height = `${r.height}px`;
    line = document.createElement("div");
    line.className = "drop-line";
    document.body.append(ghost, line);
    source.classList.add("dragging");
    document.body.classList.add("reordering");
  };

  const move = (ev: PointerEvent) => {
    if (!ghost) {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
      start();
    }
    ghost!.style.translate = `${ev.clientX - x0}px ${ev.clientY - y0}px`;
    if (scroller) {
      const box = scroller.getBoundingClientRect();
      if (ev.clientY < box.top + 32) scroller.scrollBy(0, -14);
      if (ev.clientY > box.bottom - 32) scroller.scrollBy(0, 14);
    }
    const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>(`[${attr}]`) ?? null;
    if (!el || el === source) return mark(null, "before");
    const r = el.getBoundingClientRect();
    const at = (ev.clientY - r.top) / r.height;
    mark(el, into ? (at < 0.25 ? "before" : at > 0.75 ? "after" : "into") : at < 0.5 ? "before" : "after");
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
    if (!ghost) return;
    const held = ghost;
    const target = over;
    const where = place;
    mark(null, "before");
    line?.remove();
    document.body.classList.remove("reordering");
    window.addEventListener("click", swallow, true);
    window.setTimeout(() => window.removeEventListener("click", swallow, true));
    if (drop && target) {
      const first = new Map(all(attr).map((el) => [el.getAttribute(attr)!, el.getBoundingClientRect()]));
      first.set(source.getAttribute(attr)!, held.getBoundingClientRect());
      held.remove();
      source.classList.remove("dragging");
      onDrop(target.getAttribute(attr)!, where);
      settle(attr, first);
      return;
    }
    held.animate([{ translate: "0px 0px" }], { duration: 200, easing: "cubic-bezier(.2, .8, .2, 1)" }).finished.finally(() => {
      held.remove();
      source.classList.remove("dragging");
    });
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
