import { VIEW } from '$lib/config';
import type { CellRect, Point } from '$lib/geometry';

export interface CameraView {
  readonly x: number;
  readonly y: number;
  readonly cellSize: number;
  readonly width: number;
  readonly height: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export class Camera implements CameraView {
  x = $state(0);
  y = $state(0);
  cellSize = $state<number>(VIEW.initialCellSize);
  width = $state(0);
  height = $state(0);

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    const firstLayout = this.width === 0 && this.height === 0;
    const center = firstLayout ? { x: 0, y: 0 } : this.center();
    this.width = width;
    this.height = height;
    this.centerOn(center);
  }

  center(): Point {
    return this.screenToWorld(this.width / 2, this.height / 2);
  }

  centerOn(p: Point): void {
    this.x = p.x - this.width / 2 / this.cellSize;
    this.y = p.y - this.height / 2 / this.cellSize;
  }

  screenToWorld(px: number, py: number): Point {
    return { x: this.x + px / this.cellSize, y: this.y + py / this.cellSize };
  }

  cellAt(px: number, py: number): Point {
    const p = this.screenToWorld(px, py);
    return { x: Math.floor(p.x), y: Math.floor(p.y) };
  }

  pan(dx: number, dy: number): void {
    this.x -= dx / this.cellSize;
    this.y -= dy / this.cellSize;
  }

  zoomAt(px: number, py: number, factor: number): void {
    const anchor = this.screenToWorld(px, py);
    this.cellSize = clamp(this.cellSize * factor, VIEW.minCellSize, VIEW.maxCellSize);
    this.x = anchor.x - px / this.cellSize;
    this.y = anchor.y - py / this.cellSize;
  }

  visibleCells(): CellRect {
    const x = Math.floor(this.x);
    const y = Math.floor(this.y);
    const w = Math.ceil(this.x + this.width / this.cellSize) - x;
    const h = Math.ceil(this.y + this.height / this.cellSize) - y;
    return { x, y, w: Math.max(0, w), h: Math.max(0, h) };
  }

  reset(): void {
    this.cellSize = VIEW.initialCellSize;
    this.centerOn({ x: 0, y: 0 });
  }

  fit(rect: CellRect, padding: number = VIEW.fitPadding): void {
    if (this.width === 0 || this.height === 0) return;
    const sx = this.width / (rect.w + padding * 2);
    const sy = this.height / (rect.h + padding * 2);
    this.cellSize = clamp(Math.min(sx, sy), VIEW.minCellSize, VIEW.maxCellSize);
    this.centerOn({ x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 });
  }
}
