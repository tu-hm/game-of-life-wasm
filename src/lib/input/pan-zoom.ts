import { VIEW } from '$lib/config';

export interface PanZoomHandlers {
  onPan(dx: number, dy: number): void;
  onZoom(x: number, y: number, factor: number): void;
  onTap(x: number, y: number): void;
}

interface Pointer {
  x: number;
  y: number;
}

export function attachPanZoom(el: HTMLElement, handlers: PanZoomHandlers): () => void {
  const pointers = new Map<number, Pointer>();
  let travelled = 0;

  const local = (e: PointerEvent | WheelEvent): Pointer => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const pinch = () => {
    const [a, b] = [...pointers.values()];
    return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  function onPointerDown(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    if (pointers.size === 1) travelled = 0;
    else travelled = Infinity;
  }

  function onPointerMove(e: PointerEvent) {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;

    if (pointers.size === 1) {
      const p = local(e);
      travelled += Math.hypot(p.x - prev.x, p.y - prev.y);
      pointers.set(e.pointerId, p);
      if (travelled > VIEW.tapSlop) handlers.onPan(p.x - prev.x, p.y - prev.y);
    } else if (pointers.size === 2) {
      const before = pinch();
      pointers.set(e.pointerId, local(e));
      const after = pinch();
      handlers.onPan(after.cx - before.cx, after.cy - before.cy);
      if (before.dist > 0) handlers.onZoom(after.cx, after.cy, after.dist / before.dist);
    }
  }

  function onPointerUp(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    if (pointers.size === 0 && travelled <= VIEW.tapSlop && e.type === 'pointerup') handlers.onTap(p.x, p.y);
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault();
    const { x, y } = local(e);
    const delta = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
    handlers.onZoom(x, y, Math.exp(-delta * VIEW.zoomSensitivity));
  }

  el.addEventListener('pointerdown', onPointerDown);
  el.addEventListener('pointermove', onPointerMove);
  el.addEventListener('pointerup', onPointerUp);
  el.addEventListener('pointercancel', onPointerUp);
  el.addEventListener('wheel', onWheel, { passive: false });

  return () => {
    el.removeEventListener('pointerdown', onPointerDown);
    el.removeEventListener('pointermove', onPointerMove);
    el.removeEventListener('pointerup', onPointerUp);
    el.removeEventListener('pointercancel', onPointerUp);
    el.removeEventListener('wheel', onWheel);
  };
}
