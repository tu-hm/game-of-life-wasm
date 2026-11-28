import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SIMULATION } from '$lib/config';
import type { CellRect } from '$lib/geometry';

vi.mock('$lib/wasm/universe', () => {
  class FakeUniverse {
    live = new Set<string>();
    freed = false;
    set_colors() {}
    tick() {}
    toggle(x: number, y: number) {
      const k = `${x},${y}`;
      if (!this.live.delete(k)) this.live.add(k);
    }
    clear() { this.live.clear(); }
    randomize(x: number, y: number, w: number, h: number, density: number) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (density > 0) this.live.add(`${x + i},${y + j}`);
    }
    population() { return this.live.size; }
    chunk_count() { return this.live.size ? 1 : 0; }
    free() { this.freed = true; }
  }
  return {
    Universe: FakeUniverse,
    loadWasm: vi.fn(async () => ({}) as WebAssembly.Memory),
    viewportPixels: (_m: unknown, _u: unknown, r: CellRect) => new Uint8ClampedArray(r.w * r.h * 4),
    liveBounds: (u: FakeUniverse) => (u.live.size ? { x: 0, y: 0, w: 1, h: 1 } : null),
  };
});

const { Game } = await import('./game.svelte');

let pending: FrameRequestCallback | null = null;
const frame = (t: number) => {
  const cb = pending;
  pending = null;
  cb?.(t);
};

beforeEach(() => {
  pending = null;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    pending = cb;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => { pending = null; });
});

afterEach(() => vi.unstubAllGlobals());

async function readyGame() {
  const game = new Game();
  await game.init({ x: 0, y: 0, w: 4, h: 3 });
  game.clear();
  return game;
}

describe('Game', () => {
  it('has no pixels or bounds before init', () => {
    const game = new Game();
    expect(game.ready).toBe(false);
    expect(game.pixels({ x: 0, y: 0, w: 2, h: 2 })).toBeNull();
    expect(game.bounds()).toBeNull();
  });

  it('init seeds the given area and becomes ready', async () => {
    const game = new Game();
    await game.init({ x: -2, y: -2, w: 4, h: 3 });
    expect(game.ready).toBe(true);
    expect(game.population).toBe(12);
    expect(game.chunkCount).toBe(1);
  });

  it('pixels returns one RGBA pixel per requested cell', async () => {
    const game = await readyGame();
    expect(game.pixels({ x: -10, y: 5, w: 3, h: 2 })).toHaveLength(3 * 2 * 4);
  });

  it('step advances one generation, bumps version and measures tick time', async () => {
    const game = await readyGame();
    const v = game.version;
    game.step();
    expect(game.generation).toBe(1);
    expect(game.version).toBe(v + 1);
    expect(game.tickMs).toBeGreaterThanOrEqual(0);
  });

  it('toggleCell works at any (including negative) coordinate', async () => {
    const game = await readyGame();
    game.toggleCell(-1_000_000, 42);
    expect(game.population).toBe(1);
    game.toggleCell(-1_000_000, 42);
    expect(game.population).toBe(0);
  });

  it('randomize fills the given area and resets the generation', async () => {
    const game = await readyGame();
    game.step();
    game.randomize({ x: 100, y: 100, w: 5, h: 5 });
    expect(game.generation).toBe(0);
    expect(game.population).toBe(25);
    game.clear();
    expect(game.population).toBe(0);
    expect(game.bounds()).toBeNull();
  });

  it('play does nothing until the game is ready', () => {
    const game = new Game();
    game.play();
    expect(game.running).toBe(false);
    expect(pending).toBeNull();
  });

  it('the loop steps at most once per 1000/fps ms', async () => {
    const game = await readyGame();
    game.fps = 10;
    game.play();
    frame(100);
    frame(150);
    frame(199);
    frame(200);
    expect(game.generation).toBe(2);
  });

  it('toggleRunning switches between play and pause', async () => {
    const game = await readyGame();
    game.toggleRunning();
    expect(game.running).toBe(true);
    game.toggleRunning();
    expect(game.running).toBe(false);
    expect(pending).toBeNull();
  });

  it('destroy stops the loop and frees the universe', async () => {
    const game = await readyGame();
    game.play();
    game.destroy();
    expect(game.running).toBe(false);
    expect(game.ready).toBe(false);
    expect(game.pixels({ x: 0, y: 0, w: 1, h: 1 })).toBeNull();
  });

  it('uses the default fps from config', () => {
    expect(new Game().fps).toBe(SIMULATION.defaultFps);
  });
});
