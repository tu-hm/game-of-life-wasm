import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { initSync } from '$wasm/gol_wasm.js';
import { liveBounds, Universe, viewportPixels } from './universe';

let memory: WebAssembly.Memory;

beforeAll(() => {
  const bytes = readFileSync(new URL('../../../wasm/pkg/gol_wasm_bg.wasm', import.meta.url));
  memory = initSync({ module: bytes }).memory;
});

const ALIVE = 0xff00ff00;
const DEAD = 0xff000000;

function universe(cells: [number, number][] = []) {
  const u = new Universe();
  u.set_colors(ALIVE, DEAD);
  for (const [x, y] of cells) u.set_alive(x, y, true);
  return u;
}

function aliveIn(u: Universe, x: number, y: number, w: number, h: number): [number, number][] {
  const px = new Uint32Array(viewportPixels(memory, u, { x, y, w, h }).slice().buffer);
  const out: [number, number][] = [];
  px.forEach((p, i) => p === ALIVE && out.push([x + (i % w), y + Math.floor(i / w)]));
  return out;
}

describe('Universe (real wasm)', () => {
  it('stores cells anywhere, including far negative coordinates', () => {
    const u = universe([[-1_000_000, 5], [0, 0], [2_000_000, -3]]);
    expect(u.is_alive(-1_000_000, 5)).toBe(true);
    expect(u.is_alive(1, 0)).toBe(false);
    expect(u.population()).toBe(3);
    expect(u.chunk_count()).toBe(3);
    u.free();
  });

  it('renders only the requested viewport as RGBA pixels', () => {
    const u = universe([[-1, -1], [2, 0], [500, 500]]);
    expect(aliveIn(u, -1, -1, 4, 2)).toEqual([[-1, -1], [2, 0]]);
    u.free();
  });

  it('a blinker oscillates across the origin (chunk borders)', () => {
    const u = universe([[-1, 0], [0, 0], [1, 0]]);
    u.tick();
    expect(aliveIn(u, -2, -2, 5, 5)).toEqual([[0, -1], [0, 0], [0, 1]]);
    u.tick();
    expect(aliveIn(u, -2, -2, 5, 5)).toEqual([[-1, 0], [0, 0], [1, 0]]);
    u.free();
  });

  it('a glider keeps going forever (no edges)', () => {
    const u = universe([[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]);
    for (let i = 0; i < 4 * 200; i++) u.tick();
    expect(u.population()).toBe(5);
    expect(liveBounds(u)).toEqual({ x: 200, y: 200, w: 3, h: 3 });
    u.free();
  });

  it('liveBounds is null when empty', () => {
    const u = universe();
    expect(liveBounds(u)).toBeNull();
    u.free();
  });

  it('randomize only affects the given rectangle', () => {
    const u = universe([[-50, -50]]);
    u.randomize(0, 0, 100, 100, 1);
    expect(u.population()).toBe(100 * 100 + 1);
    u.clear();
    expect(u.population()).toBe(0);
    u.free();
  });

  it('a large viewport (1920×1080 cells) renders quickly', () => {
    const u = universe();
    u.randomize(-500, -500, 1000, 1000, 0.3);
    const start = performance.now();
    viewportPixels(memory, u, { x: -960, y: -540, w: 1920, h: 1080 });
    expect(performance.now() - start).toBeLessThan(100);
    u.free();
  });
});
