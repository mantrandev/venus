import type { DragEvent as ReactDragEvent } from "react";

export type Place = "before" | "after" | "into";

const all = (attr: string) => [...document.querySelectorAll<HTMLElement>(`[${attr}]`)];

function settle(attr: string, first: Map<string, { left: number; top: number }>) {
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

export function startDrag(
  e: ReactDragEvent<HTMLElement>,
  attr: string,
  text: string,
  into: boolean,
  onDrop?: (overId: string, place: Place) => void,
) {
  const source = e.currentTarget;
  const scroller = source.closest<HTMLElement>(".items, .nav");
  const box = source.getBoundingClientRect();
  const grabX = e.clientX - box.left;
  const grabY = e.clientY - box.top;
  let over: HTMLElement | null = null;
  let place: Place = "before";
  let leaveTimer: number | undefined;

  e.dataTransfer.setData("text/plain", text);
  e.dataTransfer.effectAllowed = "copyMove";

  const line = document.createElement("div");
  line.className = "drop-line";
  document.body.append(line);
  const dimTimer = window.setTimeout(() => {
    source.classList.add("dragging");
    document.body.classList.add("reordering");
  });

  const mark = (el: HTMLElement | null, next: Place) => {
    over?.classList.remove("drop-into");
    over = el;
    place = next;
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

  const move = (ev: DragEvent) => {
    window.clearTimeout(leaveTimer);
    const target = ev.target as Element;
    if (scroller?.contains(target)) {
      const view = scroller.getBoundingClientRect();
      if (ev.clientY < view.top + 32) scroller.scrollBy(0, -14);
      if (ev.clientY > view.bottom - 32) scroller.scrollBy(0, 14);
    }
    const el = target.closest<HTMLElement>(`[${attr}]`);
    if (!el || el === source) return mark(null, "before");
    ev.preventDefault();
    ev.dataTransfer!.dropEffect = "move";
    const r = el.getBoundingClientRect();
    const at = (ev.clientY - r.top) / r.height;
    mark(el, into ? (at < 0.25 ? "before" : at > 0.75 ? "after" : "into") : at < 0.5 ? "before" : "after");
  };

  const leave = () => {
    window.clearTimeout(leaveTimer);
    leaveTimer = window.setTimeout(() => mark(null, "before"), 100);
  };

  const drop = (ev: DragEvent) => {
    if (!over) return;
    ev.preventDefault();
    const overId = over.getAttribute(attr)!;
    const where = place;
    const first = new Map<string, { left: number; top: number }>(all(attr).map((el) => [el.getAttribute(attr)!, el.getBoundingClientRect()]));
    first.set(source.getAttribute(attr)!, { left: ev.clientX - grabX, top: ev.clientY - grabY });
    finish();
    onDrop?.(overId, where);
    settle(attr, first);
  };

  const finish = () => {
    window.clearTimeout(dimTimer);
    window.clearTimeout(leaveTimer);
    window.removeEventListener("dragover", move);
    window.removeEventListener("dragleave", leave);
    window.removeEventListener("drop", drop);
    source.removeEventListener("dragend", finish);
    mark(null, "before");
    line.remove();
    source.classList.remove("dragging");
    document.body.classList.remove("reordering");
  };

  if (onDrop) {
    window.addEventListener("dragover", move);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
  }
  source.addEventListener("dragend", finish);
}
