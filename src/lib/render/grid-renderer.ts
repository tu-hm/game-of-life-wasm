import { COLORS, VIEW } from '$lib/config';
import type { CellRect } from '$lib/geometry';
import type { CameraView } from '$lib/view/camera.svelte';

export interface Frame {
  pixels: Uint8ClampedArray<ArrayBuffer> | null;
  rect: CellRect;
  camera: CameraView;
}

export function placement(rect: CellRect, camera: CameraView) {
  const s = camera.cellSize;
  return { dx: (rect.x - camera.x) * s, dy: (rect.y - camera.y) * s, dw: rect.w * s, dh: rect.h * s };
}

export function gridLines(rect: CellRect, camera: CameraView): { xs: number[]; ys: number[] } {
  const s = camera.cellSize;
  const xs = Array.from({ length: rect.w + 1 }, (_, i) => (rect.x + i - camera.x) * s);
  const ys = Array.from({ length: rect.h + 1 }, (_, i) => (rect.y + i - camera.y) * s);
  return { xs, ys };
}

export class GridRenderer {
  readonly #canvas: HTMLCanvasElement;
  readonly #ctx: CanvasRenderingContext2D;
  readonly #cells: HTMLCanvasElement;
  readonly #cellsCtx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d', { alpha: false })!;
    this.#cells = document.createElement('canvas');
    this.#cellsCtx = this.#cells.getContext('2d')!;
  }

  draw({ pixels, rect, camera }: Frame): void {
    const dpr = window.devicePixelRatio || 1;
    this.#resizeBacking(camera, dpr);

    const ctx = this.#ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COLORS.dead;
    ctx.fillRect(0, 0, camera.width, camera.height);

    if (pixels && rect.w > 0 && rect.h > 0) {
      if (this.#cells.width !== rect.w || this.#cells.height !== rect.h) {
        this.#cells.width = rect.w;
        this.#cells.height = rect.h;
      }
      this.#cellsCtx.putImageData(new ImageData(pixels, rect.w, rect.h), 0, 0);
      const { dx, dy, dw, dh } = placement(rect, camera);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.#cells, dx, dy, dw, dh);
    }

    if (camera.cellSize >= VIEW.gridLinesMinCellSize) this.#drawGridLines(rect, camera, dpr);
  }

  #resizeBacking(camera: CameraView, dpr: number): void {
    const w = Math.round(camera.width * dpr);
    const h = Math.round(camera.height * dpr);
    if (this.#canvas.width !== w || this.#canvas.height !== h) {
      this.#canvas.width = w;
      this.#canvas.height = h;
    }
  }

  #drawGridLines(rect: CellRect, camera: CameraView, dpr: number): void {
    const ctx = this.#ctx;
    const { xs, ys } = gridLines(rect, camera);
    const snap = (v: number) => (Math.round(v * dpr) + 0.5) / dpr;

    ctx.beginPath();
    for (const x of xs) {
      ctx.moveTo(snap(x), 0);
      ctx.lineTo(snap(x), camera.height);
    }
    for (const y of ys) {
      ctx.moveTo(0, snap(y));
      ctx.lineTo(camera.width, snap(y));
    }
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1 / dpr;
    ctx.stroke();
  }
}
