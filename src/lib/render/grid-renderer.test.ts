import { describe, expect, it } from 'vitest';
import type { CameraView } from '$lib/view/camera.svelte';
import { gridLines, placement } from './grid-renderer';

const camera = (over: Partial<CameraView> = {}): CameraView => ({
  x: 0, y: 0, cellSize: 10, width: 100, height: 50, ...over,
});

describe('placement', () => {
  it('maps the cell image 1:1 onto the screen when aligned', () => {
    const rect = { x: 0, y: 0, w: 10, h: 5 };
    expect(placement(rect, camera())).toEqual({ dx: 0, dy: 0, dw: 100, dh: 50 });
  });

  it('shifts by the sub-cell scroll offset', () => {
    const rect = { x: 2, y: -4, w: 11, h: 6 };
    expect(placement(rect, camera({ x: 2.5, y: -3.25 }))).toEqual({ dx: -5, dy: -7.5, dw: 110, dh: 60 });
  });

  it('scales with zoom', () => {
    const rect = { x: 0, y: 0, w: 4, h: 2 };
    expect(placement(rect, camera({ cellSize: 32 }))).toMatchObject({ dw: 128, dh: 64 });
  });
});

describe('gridLines', () => {
  it('returns one line per cell edge, offset by the camera', () => {
    const { xs, ys } = gridLines({ x: 1, y: 0, w: 3, h: 1 }, camera({ x: 1.5 }));
    expect(xs).toEqual([-5, 5, 15, 25]);
    expect(ys).toEqual([0, 10]);
  });
});
