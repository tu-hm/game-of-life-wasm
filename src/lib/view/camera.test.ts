import { describe, expect, it } from 'vitest';
import { VIEW } from '$lib/config';
import { Camera } from './camera.svelte';

function camera(width = 800, height = 600) {
  const c = new Camera();
  c.resize(width, height);
  return c;
}

describe('Camera', () => {
  it('centres the origin on first layout', () => {
    const c = camera();
    expect(c.center()).toEqual({ x: 0, y: 0 });
    expect(c.cellSize).toBe(VIEW.initialCellSize);
  });

  it('keeps the centre when resized', () => {
    const c = camera();
    c.centerOn({ x: 100, y: -40 });
    c.resize(400, 1000);
    expect(c.center()).toEqual({ x: 100, y: -40 });
  });

  it('cellAt floors, including negative coordinates', () => {
    const c = camera(80, 80);
    expect(c.cellAt(0, 0)).toEqual({ x: -5, y: -5 });
    expect(c.cellAt(39, 39)).toEqual({ x: -1, y: -1 });
    expect(c.cellAt(40, 40)).toEqual({ x: 0, y: 0 });
  });

  it('pan moves the world with the pointer', () => {
    const c = camera();
    const before = c.screenToWorld(100, 100);
    c.pan(16, -8);
    expect(c.screenToWorld(116, 92)).toEqual(before);
  });

  it('zoomAt keeps the world point under the cursor fixed', () => {
    const c = camera();
    const anchor = c.screenToWorld(123, 456);
    c.zoomAt(123, 456, 2.5);
    expect(c.cellSize).toBe(VIEW.initialCellSize * 2.5);
    const after = c.screenToWorld(123, 456);
    expect(after.x).toBeCloseTo(anchor.x);
    expect(after.y).toBeCloseTo(anchor.y);
  });

  it('zoom is clamped to the configured range', () => {
    const c = camera();
    c.zoomAt(0, 0, 1e6);
    expect(c.cellSize).toBe(VIEW.maxCellSize);
    c.zoomAt(0, 0, 1e-6);
    expect(c.cellSize).toBe(VIEW.minCellSize);
  });

  it('visibleCells covers the whole viewport and nothing more than needed', () => {
    const c = camera(100, 50);
    c.cellSize = 10;
    c.x = 2.5;
    c.y = -1;
    expect(c.visibleCells()).toEqual({ x: 2, y: -1, w: 11, h: 5 });
  });

  it('fit zooms and centres on a rectangle', () => {
    const c = camera(800, 600);
    c.fit({ x: 1000, y: 1000, w: 92, h: 10 }, 4);
    expect(c.cellSize).toBe(8);
    expect(c.center()).toEqual({ x: 1046, y: 1005 });
  });

  it('reset returns to the origin at default zoom', () => {
    const c = camera();
    c.zoomAt(10, 10, 3);
    c.pan(500, 500);
    c.reset();
    expect(c.cellSize).toBe(VIEW.initialCellSize);
    expect(c.center()).toEqual({ x: 0, y: 0 });
  });
});
